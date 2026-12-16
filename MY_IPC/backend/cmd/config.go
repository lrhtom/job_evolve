package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
)

type Config struct {
	GateHost           string `json:"gateHost"`
	GatePort           int    `json:"gatePort"`
	TicketBase         string `json:"ticketBase"`
	ClientID           string `json:"clientId"`
	ClientSecret       string `json:"clientSecret"`
	APIKey             string `json:"apiKey"`
	PassTimeoutSeconds int    `json:"passTimeoutSeconds"`
}

type ConfigInput struct {
	GateHost           string `json:"gateHost"`
	GatePort           int    `json:"gatePort"`
	TicketBase         string `json:"ticketBase"`
	ClientID           string `json:"clientId"`
	ClientSecret       string `json:"clientSecret"`
	APIKey             string `json:"apiKey"`
	PassTimeoutSeconds int    `json:"passTimeoutSeconds"`
}

type PublicConfig struct {
	GateHost           string `json:"gateHost"`
	GatePort           int    `json:"gatePort"`
	TicketBase         string `json:"ticketBase"`
	ClientID           string `json:"clientId"`
	HasClientSecret    bool   `json:"hasClientSecret"`
	HasAPIKey          bool   `json:"hasApiKey"`
	PassTimeoutSeconds int    `json:"passTimeoutSeconds"`
}

type ConfigStore struct {
	mu   sync.RWMutex
	path string
	cfg  Config
}

var hostnamePattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9.-]*$`)

func defaultConfig() Config {
	return Config{
		GateHost: "192.168.10.86", GatePort: 18002,
		TicketBase: "http://127.0.0.1:18080/v3.2/supplier",
		ClientID:   "MOCK_CLIENT_ID", ClientSecret: "MOCK_CLIENT_SECRET",
		PassTimeoutSeconds: 15,
	}
}

func loadConfig(path string) (*ConfigStore, error) {
	store := &ConfigStore{path: path, cfg: defaultConfig()}
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return store, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(data, &store.cfg); err != nil {
		return nil, fmt.Errorf("读取配置失败: %w", err)
	}
	if err := store.cfg.validate(); err != nil {
		return nil, fmt.Errorf("配置无效: %w", err)
	}
	return store, nil
}

func (store *ConfigStore) get() Config {
	store.mu.RLock()
	defer store.mu.RUnlock()
	return store.cfg
}

func (store *ConfigStore) public() PublicConfig {
	cfg := store.get()
	return PublicConfig{
		GateHost: cfg.GateHost, GatePort: cfg.GatePort,
		TicketBase: cfg.TicketBase, ClientID: cfg.ClientID,
		HasClientSecret: cfg.ClientSecret != "", HasAPIKey: cfg.APIKey != "",
		PassTimeoutSeconds: cfg.PassTimeoutSeconds,
	}
}

func (store *ConfigStore) save(input ConfigInput) error {
	store.mu.Lock()
	defer store.mu.Unlock()

	cfg := Config{
		GateHost: strings.TrimSpace(input.GateHost), GatePort: input.GatePort,
		TicketBase:   strings.TrimRight(strings.TrimSpace(input.TicketBase), "/"),
		ClientID:     strings.TrimSpace(input.ClientID),
		ClientSecret: store.cfg.ClientSecret, APIKey: store.cfg.APIKey,
		PassTimeoutSeconds: input.PassTimeoutSeconds,
	}
	if input.ClientSecret != "" {
		cfg.ClientSecret = input.ClientSecret
	}
	if input.APIKey != "" {
		cfg.APIKey = input.APIKey
	}
	if err := cfg.validate(); err != nil {
		return err
	}

	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(store.path), 0700); err != nil {
		return err
	}
	temporaryPath := store.path + ".tmp"
	if err := os.WriteFile(temporaryPath, data, 0600); err != nil {
		return err
	}
	if err := os.Rename(temporaryPath, store.path); err != nil {
		os.Remove(temporaryPath)
		return err
	}
	store.cfg = cfg
	return nil
}

func (cfg Config) validate() error {
	if cfg.GateHost == "" || strings.ContainsAny(cfg.GateHost, "/\\ \t\r\n") {
		return errors.New("请输入闸机 IP 或主机名")
	}
	if cfg.GatePort < 1 || cfg.GatePort > 65535 {
		return errors.New("闸机端口必须在 1 到 65535 之间")
	}
	if net.ParseIP(cfg.GateHost) == nil && !hostnamePattern.MatchString(cfg.GateHost) {
		return errors.New("闸机地址格式无效")
	}
	parsed, err := url.Parse(cfg.TicketBase)
	if err != nil || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.User != nil || parsed.RawQuery != "" || parsed.Fragment != "" {
		return errors.New("票务地址须为完整的 HTTP 或 HTTPS 基础地址")
	}
	if cfg.ClientID == "" || cfg.ClientSecret == "" {
		return errors.New("票务 Client ID 和 Client Secret 不能为空")
	}
	if cfg.PassTimeoutSeconds < 1 || cfg.PassTimeoutSeconds > 300 {
		return errors.New("通行等待时间必须在 1 到 300 秒之间")
	}
	return nil
}
