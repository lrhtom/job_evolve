package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

func main() {
	listenAddress := flag.String("listen", "127.0.0.1:18081", "页面和 API 监听地址")
	allowLAN := flag.Bool("allow-lan", false, "允许局域网访问（须同时设置登录密码）")
	password := flag.String("password", "", "控制台登录密码（也可通过环境变量 MY_IPC_PASSWORD 设置）")
	configPath := flag.String("config", "config.json", "连接设置保存路径")
	webDirectory := flag.String("web-dir", "frontend", "前端文件目录")
	flag.Parse()

	if *password == "" {
		*password = os.Getenv("MY_IPC_PASSWORD")
	}
	if err := validateListenAddress(*listenAddress, *allowLAN, *password); err != nil {
		log.Fatal(err)
	}

	store, err := loadConfig(*configPath)
	if err != nil {
		log.Fatal(err)
	}
	if _, err := os.Stat(*webDirectory + "/index.html"); err != nil {
		log.Fatalf("未找到页面文件: %v", err)
	}
	app := newApp(store)
	auth := newAuthManager(*password)
	mux := buildMux(app, store, auth, *webDirectory)

	server := &http.Server{
		Addr: *listenAddress, Handler: securityHeaders(mux),
		ReadHeaderTimeout: 5 * time.Second,
	}
	go func() {
		log.Printf("MY_IPC 页面 http://%s", *listenAddress)
		if *allowLAN {
			if _, port, err := net.SplitHostPort(*listenAddress); err == nil {
				for _, lanIP := range localIPv4Addresses() {
					log.Printf("手机/局域网访问: http://%s:%s/", lanIP, port)
				}
			}
		}
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal(err)
		}
	}()
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop
	if app.snapshot().Running {
		app.Stop()
	}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if err := server.Shutdown(ctx); err != nil {
		log.Print(err)
	}
}

func buildMux(app *App, store *ConfigStore, auth *authManager, webDirectory string) *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/auth", auth.handleStatus)
	mux.HandleFunc("POST /api/login", func(w http.ResponseWriter, r *http.Request) {
		auth.handleLogin(w, r, app.log)
	})
	mux.HandleFunc("POST /api/logout", auth.handleLogout)

	mux.HandleFunc("GET /api/state", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, app.snapshot())
	}))
	mux.HandleFunc("GET /api/config", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, store.public())
	}))
	mux.HandleFunc("POST /api/config", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		if !sameOrigin(r) {
			writeError(w, http.StatusForbidden, "请求来源不匹配")
			return
		}
		if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
			writeError(w, http.StatusUnsupportedMediaType, "请提交 JSON")
			return
		}
		var input ConfigInput
		decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "连接设置格式无效")
			return
		}
		if err := app.saveConfig(input); err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		app.log("system", "连接设置已保存")
		writeJSON(w, http.StatusOK, store.public())
	}))
	mux.HandleFunc("POST /api/start", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		if !sameOrigin(r) {
			writeError(w, http.StatusForbidden, "请求来源不匹配")
			return
		}
		mode := "auto"
		if r.ContentLength > 0 {
			var input struct {
				Mode string `json:"mode"`
			}
			if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input); err != nil {
				writeError(w, http.StatusBadRequest, "运行模式格式无效")
				return
			}
			mode = input.Mode
		}
		if err := app.Start(mode); err != nil {
			writeError(w, http.StatusConflict, err.Error())
			return
		}
		writeJSON(w, http.StatusAccepted, app.snapshot())
	}))
	mux.HandleFunc("POST /api/stop", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		if !sameOrigin(r) {
			writeError(w, http.StatusForbidden, "请求来源不匹配")
			return
		}
		if err := app.Stop(); err != nil {
			writeError(w, http.StatusConflict, err.Error())
			return
		}
		writeJSON(w, http.StatusAccepted, app.snapshot())
	}))
	mux.HandleFunc("POST /api/manual", auth.wrap(func(w http.ResponseWriter, r *http.Request) {
		if !sameOrigin(r) {
			writeError(w, http.StatusForbidden, "请求来源不匹配")
			return
		}
		if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
			writeError(w, http.StatusUnsupportedMediaType, "请提交 JSON")
			return
		}
		var input ManualAction
		decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "手动操作参数无效")
			return
		}
		result, err := app.Manual(input)
		if err != nil {
			writeError(w, http.StatusConflict, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, result)
	}))
	mux.Handle("GET /", http.FileServer(http.Dir(webDirectory)))
	return mux
}

func localIPv4Addresses() []string {
	var ips []string
	addrs, err := net.InterfaceAddrs()
	if err != nil {
		return ips
	}
	for _, addr := range addrs {
		ipNet, ok := addr.(*net.IPNet)
		if !ok || ipNet.IP.IsLoopback() {
			continue
		}
		ip4 := ipNet.IP.To4()
		if ip4 == nil || ip4.IsLinkLocalUnicast() {
			continue
		}
		ips = append(ips, ip4.String())
	}
	return ips
}

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:")
		next.ServeHTTP(w, r)
	})
}

func sameOrigin(r *http.Request) bool {
	origin := r.Header.Get("Origin")
	if origin == "" {
		return true
	}
	return origin == fmt.Sprintf("http://%s", r.Host)
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(data); err != nil {
		log.Printf("写入应答失败: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
