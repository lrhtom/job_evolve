package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"
)

type ManualAction struct {
	Action    string `json:"action"`
	Door      int    `json:"door"`
	Status    int    `json:"status"`
	Direct    int    `json:"direct"`
	LED       int    `json:"led"`
	Color     int    `json:"color"`
	Voice     int    `json:"voice"`
	EnterMode int    `json:"enterMode"`
	FRMode    int    `json:"frMode"`
	FRSignal  string `json:"frSignal"`
	Preset    int    `json:"preset"`
	Cardless  bool   `json:"cardless"`
	FRChecked bool   `json:"frChecked"`
	Variant   string `json:"variant"`
	Enabled   bool   `json:"enabled"`
}

var frSignals = map[string]int{
	"NONE": 1044480, "HLGA": 1044481, "BIDIR": 1044482,
	"ENTRY_CARDLESS": 1044483, "ENTRY_FR": 1044484,
	"ENTRY_POTD": 1044485, "EXIT": 1044486,
	"WAKE_UP": 1040384, "STANDBY": 1040385, "TIMESTAMP": 0,
}

func (app *App) Manual(input ManualAction) (any, error) {
	app.manualMu.Lock()
	defer app.manualMu.Unlock()
	app.mu.Lock()
	gate := app.gate
	parent := app.runContext
	ready := app.state.Running && app.state.Mode == "manual" && app.state.Phase == "手动控制"
	app.mu.Unlock()
	if !ready || gate == nil {
		return nil, errors.New("请先以 IPCDemo 手动模式连接闸机")
	}
	ctx, cancel := context.WithTimeout(parent, 15*time.Second)
	defer cancel()

	var result any = map[string]string{"message": "指令已发送，请查看闸机应答与状态"}
	var err error
	switch input.Action {
	case "door":
		err = sendDoor(ctx, gate, input.Door, input.Status, input.Direct)
	case "demo-door":
		err = demoDoor(ctx, gate, input)
	case "door-status":
		var reply GatePacket
		reply, err = gate.Request(ctx, "QUERY_DOOR_STATUS", map[string]any{})
		if err == nil {
			result = json.RawMessage(reply.Data)
			app.recordDoorStatus(reply.Data)
		}
	case "pass-mode-query":
		var reply GatePacket
		reply, err = gate.Request(ctx, "QUERY_PASS_MODEL", map[string]any{})
		if err == nil {
			result = json.RawMessage(reply.Data)
			app.recordPassMode(reply.Data)
		}
	case "pass-mode-set":
		if input.EnterMode < 1 || input.EnterMode > 2 || input.FRMode < 1 || input.FRMode > 3 {
			return nil, errors.New("进场模式须为 1–2，人脸模式须为 1–3")
		}
		err = gate.Command(ctx, "SET_PASS_MODEL", map[string]int{"enter_mode": input.EnterMode, "fr_mode": input.FRMode})
	case "pass-direct":
		if input.Direct < 1 || input.Direct > 3 {
			return nil, errors.New("通行方向须为 1、2 或 3")
		}
		err = gate.Command(ctx, "SET_PASS_DIRECT", map[string]int{"direct": input.Direct})
	case "led":
		if input.LED < 1 || input.LED > 8 || !validLEDColor(input.LED, input.Color) {
			return nil, errors.New("LED 编号或灯态无效")
		}
		err = sendLED(ctx, gate, []map[string]int{{"led": input.LED, "status": input.Color}})
	case "led-preset":
		var lights []map[string]int
		lights, err = ledPreset(input.Preset, input.Cardless, input.FRChecked)
		if err == nil {
			err = sendLED(ctx, gate, lights)
		}
	case "led-test":
		for repeat := 0; repeat < 2 && err == nil; repeat++ {
			for _, color := range []int{2, 4, 1, 8} {
				err = sendLED(ctx, gate, []map[string]int{{"led": 4, "status": color}})
				if err != nil {
					break
				}
				select {
				case <-time.After(time.Second):
				case <-ctx.Done():
					return nil, ctx.Err()
				}
			}
		}
	case "buzzer":
		if input.Voice < 0 || input.Voice > 8 {
			return nil, errors.New("提示音编号须为 0–8")
		}
		err = gate.Command(ctx, "PLAY_BUZZER", map[string]int{"voice": input.Voice})
	case "fr-start":
		mode, found := frSignals[input.FRSignal]
		if !found || input.Door < 1 || input.Door > 2 {
			return nil, errors.New("人脸指令或门编号无效")
		}
		err = gate.Command(ctx, "START_FR", map[string]any{
			"mode": mode, "door_id": input.Door,
			"timestamp": time.Now().Format("20060102150405"),
		})
	case "fr-failed":
		lights, _ := ledPreset(5, false, false)
		if err = sendLED(ctx, gate, lights); err == nil {
			err = sendDoor(ctx, gate, 2, 1, 1)
		}
	case "alarm-clear":
		err = gate.Command(ctx, "CLEAR_ALARM", map[string]any{})
	case "event-reset":
		lights, _ := ledPreset(8, false, false)
		err = sendLED(ctx, gate, lights)
		if err == nil {
			app.mu.Lock()
			app.state.Alerts = map[string]bool{}
			app.mu.Unlock()
		}
	case "intrusion-monitor":
		app.mu.Lock()
		app.state.MonitorIntrusion = input.Enabled
		app.mu.Unlock()
	case "intrusion-start":
		lights, _ := ledPreset(6, false, false)
		if err = sendLED(ctx, gate, lights); err == nil {
			err = gate.Command(ctx, "PLAY_BUZZER", map[string]int{"voice": 1})
		}
		if err == nil {
			app.startAlarm(gate)
		}
	case "intrusion-stop":
		app.stopAlarm()
	default:
		return nil, errors.New("未知的手动操作")
	}
	if err != nil {
		return nil, err
	}
	app.log("command", "手动操作 "+input.Action+" 已发送")
	return result, nil
}

func sendDoor(ctx context.Context, gate *GateClient, door, status, direct int) error {
	if door < 1 || door > 2 || (status != 0 && status != 1) || direct < 1 || direct > 2 {
		return errors.New("门号、开关状态或方向无效")
	}
	return gate.Command(ctx, "OPEN_DOOR", []map[string]int{{"door": door, "status": status, "direct": direct}})
}

func demoDoor(ctx context.Context, gate *GateClient, input ManualAction) error {
	if input.Door < 1 || input.Door > 2 || (input.Status != 0 && input.Status != 1) {
		return errors.New("门号或开关状态无效")
	}
	if input.Variant != "normal" && input.Variant != "alternate" {
		return errors.New("请选择原版门控按钮类型")
	}
	if input.Variant == "normal" {
		if input.Status == 1 {
			preset := input.Door + 2
			lights, _ := ledPreset(preset, false, false)
			if err := sendLED(ctx, gate, lights); err != nil {
				return err
			}
		}
		if err := sendDoor(ctx, gate, input.Door, input.Status, 1); err != nil {
			return err
		}
		if input.Status == 0 {
			lights, _ := ledPreset(8, false, false)
			return sendLED(ctx, gate, lights)
		}
		return nil
	}
	direct := input.Direct
	if input.Status == 0 {
		direct = 2
	}
	if err := sendDoor(ctx, gate, input.Door, input.Status, direct); err != nil {
		return err
	}
	if input.Status == 1 {
		lights, _ := ledPreset(input.Door, input.Cardless, input.FRChecked)
		return sendLED(ctx, gate, lights)
	}
	return nil
}

func validLEDColor(led, color int) bool {
	if led == 4 || led == 8 {
		for _, allowed := range []int{0, 1, 2, 4, 5, 8, 15} {
			if color == allowed {
				return true
			}
		}
		return false
	}
	return color >= 0 && color <= 3
}

func sendLED(ctx context.Context, gate *GateClient, lights []map[string]int) error {
	return gate.Command(ctx, "SET_LED_STATUS", lights)
}

func ledPreset(number int, cardless, frChecked bool) ([]map[string]int, error) {
	var pairs [][2]int
	switch number {
	case 1:
		pairs = [][2]int{{1, 1}, {5, 1}, {4, 1}, {7, 2}}
		if frChecked {
			pairs = append(pairs, [2]int{4, 1})
		}
	case 2:
		pairs = [][2]int{{1, 1}, {2, 1}, {7, 2}}
		if cardless && !frChecked {
			pairs = append(pairs, [2]int{4, 1})
		}
	case 3:
		pairs = [][2]int{{1, 2}, {6, 1}, {4, 1}, {7, 1}}
	case 4:
		pairs = [][2]int{{1, 2}, {3, 1}, {7, 1}}
	case 5:
		pairs = [][2]int{{1, 1}, {3, 1}, {4, 4}, {7, 2}}
	case 6:
		pairs = [][2]int{{1, 1}, {4, 15}, {7, 2}}
	case 7:
		pairs = [][2]int{{1, 1}, {2, 1}, {3, 2}, {4, 15}, {5, 2}, {6, 2}, {7, 2}, {8, 15}}
	case 8:
		pairs = [][2]int{{1, 1}, {4, 0}, {7, 2}}
	default:
		return nil, errors.New("未知的 LED 预设")
	}
	lights := make([]map[string]int, 0, len(pairs))
	for _, pair := range pairs {
		lights = append(lights, map[string]int{"led": pair[0], "status": pair[1]})
	}
	return lights, nil
}

func (app *App) recordDoorStatus(raw json.RawMessage) {
	var doors []struct {
		Door   int `json:"door"`
		Status int `json:"status"`
	}
	if json.Unmarshal(raw, &doors) != nil {
		return
	}
	for _, door := range doors {
		if door.Door < 1 || door.Door > 2 {
			continue
		}
		label := "关闭"
		if door.Status == 1 {
			label = "开启"
		}
		app.mu.Lock()
		app.state.Doors[door.Door] = label
		if door.Door == 1 {
			app.state.Door = label
		}
		app.mu.Unlock()
	}
}

func (app *App) recordPassMode(raw json.RawMessage) {
	var mode PassMode
	if json.Unmarshal(raw, &mode) != nil {
		return
	}
	app.mu.Lock()
	app.state.PassMode = mode
	app.mu.Unlock()
}

func (app *App) observeReply(reply GatePacket) {
	if reply.Code != nil && *reply.Code != 200 {
		app.log("error", fmt.Sprintf("闸机拒绝 %s，code=%d，%s", reply.Cmd, *reply.Code, reply.Msg))
		return
	}
	app.log("command", "闸机应答 "+reply.Cmd)
}

func (app *App) observeEvent(event GatePacket) {
	app.log("event", "收到 "+event.Cmd)
	app.mu.Lock()
	defer app.mu.Unlock()
	switch event.Cmd {
	case "EVENT_COUNT_SYNC":
		var data struct {
			DoorID     int `json:"doorId"`
			EnterTotal int `json:"enterTotal"`
			LeaveTotal int `json:"leaveTotal"`
		}
		if json.Unmarshal(event.Data, &data) == nil && data.DoorID >= 1 && data.DoorID <= 2 {
			app.state.Counts[data.DoorID] = Counts{Enter: data.EnterTotal, Leave: data.LeaveTotal}
		}
	case "EVENT_SAFETY_ZONE_OCCUPIED":
		app.state.Alerts["safety"] = true
	case "EVENT_SAFETY_ZONE_CLEARED":
		app.state.Alerts["safety"] = false
	case "EVENT_MANTRAP":
		app.state.Alerts["mantrap"] = true
	case "EVENT_INTRUSION":
		if app.state.MonitorIntrusion {
			app.state.Alerts["intrusion"] = true
		}
	}
}

func (app *App) startAlarm(gate *GateClient) {
	app.mu.Lock()
	if app.alarmCancel != nil {
		app.alarmCancel()
	}
	ctx, cancel := context.WithCancel(app.runContext)
	app.alarmCancel = cancel
	app.state.Alerts["intrusion"] = true
	app.mu.Unlock()
	go func() {
		ticker := time.NewTicker(time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if err := gate.Command(ctx, "PLAY_BUZZER", map[string]int{"voice": 1}); err != nil {
					app.log("error", "入侵提示音发送失败: "+err.Error())
					return
				}
			}
		}
	}()
}

func (app *App) stopAlarm() {
	app.mu.Lock()
	defer app.mu.Unlock()
	if app.alarmCancel != nil {
		app.alarmCancel()
		app.alarmCancel = nil
	}
}
