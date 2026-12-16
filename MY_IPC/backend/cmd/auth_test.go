package main

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func TestValidateListenAddress(t *testing.T) {
	if err := validateListenAddress("127.0.0.1:18081", false, ""); err != nil {
		t.Fatalf("expected loopback without password to pass, got %v", err)
	}
	if err := validateListenAddress("localhost:18081", false, ""); err != nil {
		t.Fatalf("expected localhost without password to pass, got %v", err)
	}
	if err := validateListenAddress("0.0.0.0:18081", false, "secret123"); err == nil {
		t.Fatal("expected LAN listen without --allow-lan to fail")
	}
	if err := validateListenAddress("0.0.0.0:18081", true, ""); err == nil {
		t.Fatal("expected LAN listen without password to fail")
	}
	if err := validateListenAddress("192.168.10.115:18081", true, "secret123"); err != nil {
		t.Fatalf("expected LAN listen with --allow-lan and password to pass, got %v", err)
	}
}

func TestAuthLifecycleAndProtection(t *testing.T) {
	store, err := loadConfig(filepath.Join(t.TempDir(), "config.json"))
	if err != nil {
		t.Fatalf("loadConfig failed: %v", err)
	}
	app := newApp(store)
	auth := newAuthManager("test-pass-123")
	mux := buildMux(app, store, auth, t.TempDir())

	// 1. 未登录访问 /api/auth 应显示 required=true, authenticated=false
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/auth", nil)
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !bytes.Contains(rec.Body.Bytes(), []byte(`"authenticated":false`)) {
		t.Fatalf("unexpected /api/auth response: %d %s", rec.Code, rec.Body.String())
	}

	// 2. 未登录访问受保护 API 应返回 401
	for _, ep := range []string{"/api/state", "/api/config"} {
		rec = httptest.NewRecorder()
		req = httptest.NewRequest(http.MethodGet, ep, nil)
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401 for %s, got %d", ep, rec.Code)
		}
	}

	// 3. 错误来源被 403 拦截
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{"password":"test-pass-123"}`))
	req.Host = "192.168.10.115:18081"
	req.Header.Set("Origin", "http://evil.example")
	req.Header.Set("Content-Type", "application/json")
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for cross-origin login, got %d", rec.Code)
	}

	// 4. 连续错误密码 5 次触发 429 锁定
	for i := 0; i < maxFailedAttempts; i++ {
		rec = httptest.NewRecorder()
		req = httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{"password":"wrong"}`))
		req.RemoteAddr = "192.168.10.200:54321"
		req.Host = "192.168.10.115:18081"
		req.Header.Set("Origin", "http://192.168.10.115:18081")
		req.Header.Set("Content-Type", "application/json")
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d: expected 401, got %d", i+1, rec.Code)
		}
	}
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{"password":"test-pass-123"}`))
	req.RemoteAddr = "192.168.10.200:54321"
	req.Header.Set("Content-Type", "application/json")
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 after lockout, got %d", rec.Code)
	}

	// 5. 另一个 IP 正确密码登录成功并拿到 HttpOnly Cookie
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{"password":"test-pass-123"}`))
	req.RemoteAddr = "192.168.10.201:55555"
	req.Host = "192.168.10.115:18081"
	req.Header.Set("Origin", "http://192.168.10.115:18081")
	req.Header.Set("Content-Type", "application/json")
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on login, got %d %s", rec.Code, rec.Body.String())
	}
	cookies := rec.Result().Cookies()
	if len(cookies) == 0 || cookies[0].Name != sessionCookieName || !cookies[0].HttpOnly || cookies[0].SameSite != http.SameSiteStrictMode {
		t.Fatalf("unexpected cookie attributes: %+v", cookies)
	}
	sessionCookie := cookies[0]

	// 6. 携带 Cookie 访问 /api/state 返回 200
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, "/api/state", nil)
	req.AddCookie(sessionCookie)
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 with session cookie, got %d", rec.Code)
	}

	// 7. 退出登录后 Cookie 失效返回 401
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/logout", nil)
	req.AddCookie(sessionCookie)
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on logout, got %d", rec.Code)
	}
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, "/api/state", nil)
	req.AddCookie(sessionCookie)
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after logout, got %d", rec.Code)
	}
}
