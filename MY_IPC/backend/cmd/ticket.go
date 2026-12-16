package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type TicketClient struct {
	baseURL      string
	clientID     string
	clientSecret string
	apiKey       string
	httpClient   *http.Client
	token        string
	expiresAt    time.Time
}

type ticketResponse struct {
	Data struct {
		Passcode struct {
			RedeemStatus string `json:"redeem_status"`
		} `json:"passcode"`
	} `json:"data"`
	Error string `json:"error"`
}

func newTicketClient(cfg Config) *TicketClient {
	return &TicketClient{
		baseURL: cfg.TicketBase, clientID: cfg.ClientID,
		clientSecret: cfg.ClientSecret, apiKey: cfg.APIKey,
		httpClient: &http.Client{Timeout: 8 * time.Second},
	}
}

func (client *TicketClient) doJSON(request *http.Request, result any) error {
	response, err := client.httpClient.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(result); err != nil {
		return fmt.Errorf("票务应答格式错误: %w", err)
	}
	if response.StatusCode >= 500 {
		return fmt.Errorf("票务服务返回 HTTP %d", response.StatusCode)
	}
	if response.StatusCode == http.StatusUnauthorized {
		client.token = ""
		return errors.New("票务鉴权失败，HTTP 401")
	}
	if response.StatusCode >= 400 {
		return fmt.Errorf("票务服务返回 HTTP %d", response.StatusCode)
	}
	return nil
}

func (client *TicketClient) ensureToken(ctx context.Context) (string, error) {
	if client.token != "" && time.Until(client.expiresAt) > 30*time.Second {
		return client.token, nil
	}
	tokenURL := client.baseURL + "/oauth2/token"
	if client.apiKey != "" {
		tokenURL += "?" + url.Values{"key": {client.apiKey}}.Encode()
	}
	form := url.Values{
		"grant_type": {"client_credentials"},
		"scope":      {"https://www.prioticketapis.com/auth/supplier.redemption"},
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	credentials := url.PathEscape(client.clientID) + ":" + url.PathEscape(client.clientSecret)
	request.Header.Set("Authorization", "Basic "+base64.StdEncoding.EncodeToString([]byte(credentials)))
	request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	var tokenResponse struct {
		AccessToken string  `json:"access_token"`
		ExpiresIn   float64 `json:"expires_in"`
	}
	if err := client.doJSON(request, &tokenResponse); err != nil {
		return "", err
	}
	if tokenResponse.AccessToken == "" {
		return "", errors.New("票务鉴权未返回 access_token")
	}
	if tokenResponse.ExpiresIn <= 0 {
		tokenResponse.ExpiresIn = 3600
	}
	client.token = tokenResponse.AccessToken
	client.expiresAt = time.Now().Add(time.Duration(tokenResponse.ExpiresIn * float64(time.Second)))
	return client.token, nil
}

func (client *TicketClient) call(ctx context.Context, method, path string, payload any) (ticketResponse, error) {
	var result ticketResponse
	token, err := client.ensureToken(ctx)
	if err != nil {
		return result, err
	}
	var body io.Reader
	if payload != nil {
		encoded, err := json.Marshal(payload)
		if err != nil {
			return result, err
		}
		body = strings.NewReader(string(encoded))
	}
	request, err := http.NewRequestWithContext(ctx, method, client.baseURL+path, body)
	if err != nil {
		return result, err
	}
	request.Header.Set("Authorization", "Bearer "+token)
	if payload != nil {
		request.Header.Set("Content-Type", "application/json; charset=utf-8")
	}
	err = client.doJSON(request, &result)
	return result, err
}

func (client *TicketClient) Status(ctx context.Context, passcode string) (string, error) {
	result, err := client.call(ctx, http.MethodGet, "/redemption/"+url.PathEscape(passcode), nil)
	if err != nil {
		return "", err
	}
	return result.status(), nil
}

func (client *TicketClient) Redeem(ctx context.Context, passcode, transactionReference string) (string, error) {
	payload := map[string]any{
		"api_version": "3.2",
		"data": map[string]any{
			"kind": "redemption",
			"redemption": map[string]any{
				"passcode": passcode, "user_id": "GATE_01",
				"force_entry": false, "group_checkin": false,
				"transaction_reference": transactionReference,
				"location":              map[string]string{"location_id": "SINGLE_GATE_1"},
			},
		},
	}
	result, err := client.call(ctx, http.MethodPost, "/redemption", payload)
	if err != nil {
		return "", err
	}
	return result.status(), nil
}

func (response ticketResponse) status() string {
	if response.Data.Passcode.RedeemStatus != "" {
		return response.Data.Passcode.RedeemStatus
	}
	if response.Error != "" {
		return response.Error
	}
	return "UNKNOWN"
}
