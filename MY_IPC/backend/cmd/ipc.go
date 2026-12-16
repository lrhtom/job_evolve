package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"strings"
	"sync"
	"time"
)

var standbyLED = []map[string]int{{"led": 1, "status": 1}, {"led": 2, "status": 0}}

type LogEntry struct {
	Time    string `json:"time"`
	Kind    string `json:"kind"`
	Message string `json:"message"`
}

type State struct {
	Running          bool            `json:"running"`
	Mode             string          `json:"mode"`
	Phase            string          `json:"phase"`
	Door             string          `json:"door"`
	Doors            map[int]string  `json:"doors"`
	Ticket           string          `json:"ticket"`
	Counts           map[int]Counts  `json:"counts"`
	Alerts           map[string]bool `json:"alerts"`
	PassMode         PassMode        `json:"passMode"`
	MonitorIntrusion bool            `json:"monitorIntrusion"`
	Logs             []LogEntry      `json:"logs"`
}

type Counts struct {
	Enter int `json:"enter"`
	Leave int `json:"leave"`
}

type PassMode struct {
	EnterMode int `json:"enter_mode"`
	FRMode    int `json:"fr_mode"`
}

type App struct {
	config      *ConfigStore
	mu          sync.Mutex
	state       State
	cancel      context.CancelFunc
	runContext  context.Context
	gate        *GateClient
	alarmCancel context.CancelFunc
	manualMu    sync.Mutex
}

func newApp(config *ConfigStore) *App {
	return &App{
		config: config,
		state: State{
			Phase: "未启动", Door: "未知", Ticket: "未查询", Logs: []LogEntry{},
			Counts: map[int]Counts{1: {}, 2: {}}, Alerts: map[string]bool{},
			Doors: map[int]string{1: "未知", 2: "未知"},
		},
	}
}

func (app *App) snapshot() State {
	app.mu.Lock()
	defer app.mu.Unlock()
	copy := app.state
	copy.Logs = append([]LogEntry{}, app.state.Logs...)
	copy.Counts = make(map[int]Counts)
	for door, counts := range app.state.Counts {
		copy.Counts[door] = counts
	}
	copy.Alerts = make(map[string]bool)
	for name, active := range app.state.Alerts {
		copy.Alerts[name] = active
	}
	copy.Doors = make(map[int]string)
	for door, status := range app.state.Doors {
		copy.Doors[door] = status
	}
	return copy
}

func (app *App) update(phase, door, ticket string) {
	app.mu.Lock()
	defer app.mu.Unlock()
	if phase != "" {
		app.state.Phase = phase
	}
	if door != "" {
		app.state.Door = door
		app.state.Doors[1] = door
	}
	if ticket != "" {
		app.state.Ticket = ticket
	}
}

func (app *App) log(kind, message string) {
	app.mu.Lock()
	defer app.mu.Unlock()
	app.state.Logs = append(app.state.Logs, LogEntry{
		Time: time.Now().Format("15:04:05"), Kind: kind, Message: message,
	})
	if len(app.state.Logs) > 100 {
		app.state.Logs = append([]LogEntry{}, app.state.Logs[len(app.state.Logs)-100:]...)
	}
}

func (app *App) saveConfig(input ConfigInput) error {
	app.mu.Lock()
	defer app.mu.Unlock()
	if app.state.Running {
		return errors.New("请先停止 IPC，再修改连接设置")
	}
	return app.config.save(input)
}

func (app *App) Start(mode string) error {
	app.mu.Lock()
	defer app.mu.Unlock()
	if mode != "auto" && mode != "manual" {
		return errors.New("运行模式须为 auto 或 manual")
	}
	if app.state.Running {
		return errors.New("IPC 已在运行")
	}
	cfg := app.config.get()
	if err := cfg.validate(); err != nil {
		return err
	}
	ctx, cancel := context.WithCancel(context.Background())
	app.cancel = cancel
	app.runContext = ctx
	app.state.Running = true
	app.state.Mode = mode
	app.state.Phase = "正在连接"
	app.state.Door = "未知"
	app.state.Doors = map[int]string{1: "未知", 2: "未知"}
	app.state.Ticket = "未查询"
	app.state.Counts = map[int]Counts{1: {}, 2: {}}
	app.state.Alerts = map[string]bool{}
	app.state.PassMode = PassMode{}
	go app.run(ctx, cfg, mode)
	return nil
}

func (app *App) Stop() error {
	app.mu.Lock()
	defer app.mu.Unlock()
	if !app.state.Running {
		return errors.New("IPC 尚未运行")
	}
	app.state.Phase = "正在停止"
	if app.alarmCancel != nil {
		app.alarmCancel()
		app.alarmCancel = nil
	}
	app.cancel()
	return nil
}

func (app *App) run(ctx context.Context, cfg Config, mode string) {
	app.log("system", "正在连接闸机 "+net.JoinHostPort(cfg.GateHost, fmt.Sprint(cfg.GatePort)))
	err := app.runIPC(ctx, cfg, mode)
	app.mu.Lock()
	app.state.Running = false
	app.cancel = nil
	app.runContext = nil
	app.gate = nil
	if app.alarmCancel != nil {
		app.alarmCancel()
		app.alarmCancel = nil
	}
	if ctx.Err() != nil {
		app.state.Phase = "已停止"
	} else if err != nil {
		app.state.Phase = "运行异常"
	} else {
		app.state.Phase = "已结束"
	}
	app.mu.Unlock()
	if ctx.Err() != nil {
		app.log("system", "IPC 已停止")
	} else if err != nil {
		app.log("error", err.Error())
	}
}

func (app *App) runIPC(ctx context.Context, cfg Config, mode string) error {
	gate, err := connectGate(ctx, cfg.GateHost, cfg.GatePort)
	if err != nil {
		return fmt.Errorf("连接闸机失败: %w", err)
	}
	defer gate.Close()
	app.mu.Lock()
	app.gate = gate
	app.mu.Unlock()
	go func() {
		<-ctx.Done()
		gate.Close()
	}()
	app.log("system", "闸机 TCP 已连接")
	if _, err := gate.Request(ctx, "REG_CLIENT", map[string]int{"client_type": 1}); err != nil {
		return err
	}
	if _, err := gate.Request(ctx, "HEART_BEAT", map[string]any{}); err != nil {
		return err
	}
	if mode == "auto" {
		if err := gate.ConfirmDoor(ctx, 0); err != nil {
			return err
		}
		if err := gate.Command(ctx, "SET_LED_STATUS", standbyLED); err != nil {
			return err
		}
		app.update("等待扫码", "关闭", "未查询")
		app.log("system", "注册与心跳成功，等待扫码事件")
	} else {
		app.update("手动控制", "未知", "未查询")
		app.log("system", "IPCDemo 手动控制已就绪")
	}

	ticket := newTicketClient(cfg)
	occupied := make(map[int]bool)
	heartbeat := time.NewTicker(30 * time.Second)
	defer heartbeat.Stop()
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-gate.done:
			return fmt.Errorf("闸机连接中断: %w", gate.connectionError())
		case <-heartbeat.C:
			if _, err := gate.Request(ctx, "HEART_BEAT", map[string]any{}); err != nil {
				return err
			}
			app.log("system", "心跳正常")
		case reply := <-gate.reports:
			app.observeReply(reply)
		case event := <-gate.events:
			app.observeEvent(event)
			if mode == "auto" && event.Cmd == "EVENT_QR_CODE" {
				if err := app.handleScan(ctx, gate, ticket, cfg, event, occupied); err != nil {
					return err
				}
			} else if mode == "auto" {
				updateSafetyZone(event, occupied)
			}
		}
	}
}

func (app *App) handleScan(ctx context.Context, gate *GateClient, ticket *TicketClient, cfg Config, event GatePacket, occupied map[int]bool) error {
	if len(occupied) != 0 {
		app.log("warning", "安全区被占用，本次扫码已忽略")
		return nil
	}
	if err := gate.ConfirmDoor(ctx, 0); err != nil {
		return err
	}
	var scan struct {
		QRCodeContent string `json:"qr_code_content"`
	}
	if err := json.Unmarshal(event.Data, &scan); err != nil {
		return err
	}
	passcode := extractPasscode(scan.QRCodeContent)
	app.update("正在验票", "关闭", "查询中")
	app.log("scan", "收到扫码事件，开始查票")

	approved := false
	if passcode != "" {
		status, err := ticket.Status(ctx, passcode)
		if err != nil {
			app.log("error", "查票失败: "+err.Error())
		} else {
			app.update("", "", status)
			app.log("ticket", "预查票态 "+status)
			if status == "PENDING" {
				result, redeemError := ticket.Redeem(ctx, passcode, event.BillNo)
				if redeemError != nil {
					app.log("error", "核销失败: "+redeemError.Error())
				} else {
					app.update("", "", result)
					app.log("ticket", "核销结果 "+result)
					approved = result == "REDEEMED" || result == "CHARGED" || result == "CHECKED_IN"
				}
			}
		}
	}
	if ctx.Err() != nil {
		return ctx.Err()
	}
	if !approved {
		app.update("拒绝放行", "关闭", "未通过")
		app.log("warning", "票务未确认核销成功，拒绝开门")
		if err := gate.Command(ctx, "SET_LED_STATUS", []map[string]int{{"led": 1, "status": 2}, {"led": 2, "status": 2}}); err != nil {
			return err
		}
		if err := gate.Command(ctx, "PLAY_BUZZER", map[string]int{"voice": 4}); err != nil {
			return err
		}
		timer := time.NewTimer(200 * time.Millisecond)
		defer timer.Stop()
		select {
		case <-timer.C:
		case <-ctx.Done():
			return ctx.Err()
		}
		if err := gate.Command(ctx, "SET_LED_STATUS", standbyLED); err != nil {
			return err
		}
		app.update("等待扫码", "关闭", "未通过")
		return nil
	}
	if err := gate.Command(ctx, "OPEN_DOOR", []map[string]int{{"door": 1, "status": 1, "direct": 1}}); err != nil {
		return err
	}
	if err := gate.ConfirmDoor(ctx, 1); err != nil {
		return err
	}
	app.update("等待通行", "开启", "已核销")
	app.log("gate", "门 1 已开，等待安全区占用后清空")
	if err := gate.Command(ctx, "SET_LED_STATUS", []map[string]int{{"led": 1, "status": 1}, {"led": 2, "status": 1}}); err != nil {
		return err
	}
	if err := gate.Command(ctx, "PLAY_BUZZER", map[string]int{"voice": 3}); err != nil {
		return err
	}
	if err := app.waitForClear(ctx, gate, time.Duration(cfg.PassTimeoutSeconds)*time.Second, occupied); err != nil {
		app.update("通行异常", "开启", "已核销")
		return err
	}
	if err := gate.Command(ctx, "OPEN_DOOR", []map[string]int{{"door": 1, "status": 0, "direct": 1}}); err != nil {
		return err
	}
	if err := gate.ConfirmDoor(ctx, 0); err != nil {
		return err
	}
	if err := gate.Command(ctx, "SET_LED_STATUS", standbyLED); err != nil {
		return err
	}
	app.update("等待扫码", "关闭", "已核销")
	app.log("gate", "安全区已清空，门 1 已关闭")
	return nil
}

func (app *App) waitForClear(ctx context.Context, gate *GateClient, timeout time.Duration, occupied map[int]bool) error {
	timer := time.NewTimer(timeout)
	defer timer.Stop()
	wasOccupied := false
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-gate.done:
			return gate.connectionError()
		case <-timer.C:
			return errors.New("等待安全区清空超时，已停止控制，请人工确认门状态")
		case event := <-gate.events:
			if event.Cmd == "EVENT_SAFETY_ZONE_OCCUPIED" || event.Cmd == "EVENT_SAFETY_ZONE_CLEARED" {
				updateSafetyZone(event, occupied)
				if len(occupied) > 0 {
					wasOccupied = true
					app.log("gate", "安全区有人")
				} else if wasOccupied {
					app.log("gate", "安全区已清空")
					return nil
				}
			}
		}
	}
}

func updateSafetyZone(event GatePacket, occupied map[int]bool) {
	var data struct {
		Door int `json:"door"`
		Zone int `json:"zone"`
	}
	if json.Unmarshal(event.Data, &data) != nil || data.Door != 1 || data.Zone < 1 {
		return
	}
	if event.Cmd == "EVENT_SAFETY_ZONE_OCCUPIED" {
		occupied[data.Zone] = true
	} else if event.Cmd == "EVENT_SAFETY_ZONE_CLEARED" {
		delete(occupied, data.Zone)
	}
}

func extractPasscode(qrContent string) string {
	qrContent = strings.TrimSpace(qrContent)
	if !strings.HasPrefix(qrContent, "http://") && !strings.HasPrefix(qrContent, "https://") {
		return qrContent
	}
	parsed, err := url.Parse(qrContent)
	if err != nil {
		return ""
	}
	for _, key := range []string{"passcode", "token", "code"} {
		if value := strings.TrimSpace(parsed.Query().Get(key)); value != "" {
			return value
		}
	}
	return ""
}
