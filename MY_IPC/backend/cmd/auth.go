package main

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

const (
	sessionCookieName = "my_ipc_session"
	sessionLifetime   = 12 * time.Hour
	maxFailedAttempts = 5
	lockoutDuration   = 15 * time.Second
)

type failRecord struct {
	count       int
	lockedUntil time.Time
}

// authManager 负责控制台密码登录和内存会话校验。
type authManager struct {
	password []byte
	mu       sync.Mutex
	sessions map[string]time.Time
	failures map[string]failRecord
}

func newAuthManager(password string) *authManager {
	return &authManager{
		password: []byte(password),
		sessions: make(map[string]time.Time),
		failures: make(map[string]failRecord),
	}
}

func (a *authManager) enabled() bool {
	return len(a.password) > 0
}

func (a *authManager) isValidToken(token string) bool {
	if token == "" {
		return false
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	expiry, ok := a.sessions[token]
	if !ok {
		return false
	}
	if time.Now().After(expiry) {
		delete(a.sessions, token)
		return false
	}
	return true
}

func (a *authManager) isAuthenticated(r *http.Request) bool {
	if !a.enabled() {
		return true
	}
	cookie, err := r.Cookie(sessionCookieName)
	if err != nil {
		return false
	}
	return a.isValidToken(cookie.Value)
}

func (a *authManager) checkLocked(clientIP string) bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	rec, ok := a.failures[clientIP]
	if !ok {
		return false
	}
	if time.Now().Before(rec.lockedUntil) {
		return true
	}
	if !rec.lockedUntil.IsZero() {
		delete(a.failures, clientIP)
	}
	return false
}

func (a *authManager) recordFailure(clientIP string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	rec := a.failures[clientIP]
	rec.count++
	if rec.count >= maxFailedAttempts {
		rec.lockedUntil = time.Now().Add(lockoutDuration)
	}
	a.failures[clientIP] = rec
}

func (a *authManager) clearFailures(clientIP string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	delete(a.failures, clientIP)
}

func (a *authManager) createSession() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	token := hex.EncodeToString(buf)
	a.mu.Lock()
	// 顺便清理过期会话，防止内存堆积
	now := time.Now()
	for k, exp := range a.sessions {
		if now.After(exp) {
			delete(a.sessions, k)
		}
	}
	a.sessions[token] = now.Add(sessionLifetime)
	a.mu.Unlock()
	return token, nil
}

func (a *authManager) revoke(r *http.Request) {
	cookie, err := r.Cookie(sessionCookieName)
	if err != nil {
		return
	}
	a.mu.Lock()
	delete(a.sessions, cookie.Value)
	a.mu.Unlock()
}

func (a *authManager) wrap(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !a.isAuthenticated(r) {
			writeError(w, http.StatusUnauthorized, "请先登录控制台")
			return
		}
		next(w, r)
	}
}

func (a *authManager) handleStatus(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]bool{
		"required":      a.enabled(),
		"authenticated": a.isAuthenticated(r),
	})
}

func (a *authManager) handleLogin(w http.ResponseWriter, r *http.Request, onLog func(kind, message string)) {
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "请求来源不匹配")
		return
	}
	if !a.enabled() {
		writeJSON(w, http.StatusOK, map[string]bool{"authenticated": true})
		return
	}
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		writeError(w, http.StatusUnsupportedMediaType, "请提交 JSON")
		return
	}
	clientIP := remoteIP(r)
	if a.checkLocked(clientIP) {
		writeError(w, http.StatusTooManyRequests, "尝试次数过多，请 15 秒后再试")
		return
	}
	var input struct {
		Password string `json:"password"`
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<10))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "登录参数格式无效")
		return
	}
	if subtle.ConstantTimeCompare([]byte(input.Password), a.password) != 1 {
		a.recordFailure(clientIP)
		if onLog != nil {
			onLog("warning", "登录失败，来源: "+clientIP)
		}
		writeError(w, http.StatusUnauthorized, "密码错误")
		return
	}
	token, err := a.createSession()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "无法创建会话")
		return
	}
	a.clearFailures(clientIP)
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    token,
		Path:     "/",
		MaxAge:   int(sessionLifetime.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
	if onLog != nil {
		onLog("system", "控制台已登录，来源: "+clientIP)
	}
	writeJSON(w, http.StatusOK, map[string]bool{"authenticated": true})
}

func (a *authManager) handleLogout(w http.ResponseWriter, r *http.Request) {
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "请求来源不匹配")
		return
	}
	a.revoke(r)
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
	writeJSON(w, http.StatusOK, map[string]bool{"authenticated": false})
}

func remoteIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// validateListenAddress 校验监听地址；仅在 allowLAN 为真且设置了密码时允许非回环地址。
func validateListenAddress(listenAddress string, allowLAN bool, password string) error {
	host, _, err := net.SplitHostPort(listenAddress)
	if err != nil {
		return &listenConfigError{"监听地址格式无效，请使用 IP:端口"}
	}
	ip := net.ParseIP(host)
	isLoopback := host == "localhost" || (ip != nil && ip.IsLoopback())
	if !isLoopback && !allowLAN {
		return &listenConfigError{"控制台默认只允许本机回环地址；若需手机/局域网访问，请同时传入 --allow-lan 和 --password（或环境变量 MY_IPC_PASSWORD）"}
	}
	if !isLoopback && strings.TrimSpace(password) == "" {
		return &listenConfigError{"开启局域网访问（--allow-lan）时必须设置登录密码（--password 或环境变量 MY_IPC_PASSWORD）"}
	}
	return nil
}

type listenConfigError struct {
	msg string
}

func (e *listenConfigError) Error() string { return e.msg }
