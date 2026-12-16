package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

type GatePacket struct {
	Cmd    string          `json:"cmd"`
	BillNo string          `json:"billno"`
	Target int             `json:"target"`
	Source int             `json:"source"`
	Msg    string          `json:"msg,omitempty"`
	Data   json.RawMessage `json:"data"`
	Code   *int            `json:"code,omitempty"`
}

type GateClient struct {
	conn    net.Conn
	encoder *json.Encoder
	events  chan GatePacket
	reports chan GatePacket
	done    chan struct{}

	writeMu sync.Mutex
	mu      sync.Mutex
	pending map[string]chan GatePacket
	readErr error
	once    sync.Once
	serial  atomic.Uint64
}

func connectGate(ctx context.Context, host string, port int) (*GateClient, error) {
	address := net.JoinHostPort(host, fmt.Sprint(port))
	conn, err := (&net.Dialer{Timeout: 3 * time.Second}).DialContext(ctx, "tcp", address)
	if err != nil {
		return nil, err
	}
	client := &GateClient{
		conn: conn, encoder: json.NewEncoder(conn),
		events: make(chan GatePacket, 128), reports: make(chan GatePacket, 128), done: make(chan struct{}),
		pending: make(map[string]chan GatePacket),
	}
	go client.readPackets()
	return client, nil
}

func (client *GateClient) closeWithError(err error) {
	client.once.Do(func() {
		client.mu.Lock()
		client.readErr = err
		client.mu.Unlock()
		client.conn.Close()
		close(client.done)
	})
}

func (client *GateClient) Close() {
	client.closeWithError(net.ErrClosed)
}

func (client *GateClient) connectionError() error {
	client.mu.Lock()
	defer client.mu.Unlock()
	if client.readErr == nil {
		return net.ErrClosed
	}
	return client.readErr
}

func (client *GateClient) readPackets() {
	decoder := json.NewDecoder(client.conn)
	for {
		var packet GatePacket
		if err := decoder.Decode(&packet); err != nil {
			client.closeWithError(err)
			return
		}
		if packet.Source != 33 || packet.Target != 1 {
			continue
		}
		if strings.HasPrefix(packet.Cmd, "EVENT_") {
			select {
			case client.events <- packet:
			default:
				client.closeWithError(errors.New("闸机事件积压过多，连接已停止"))
				return
			}
			continue
		}
		client.mu.Lock()
		response := client.pending[packet.BillNo]
		client.mu.Unlock()
		if response != nil {
			select {
			case response <- packet:
			default:
			}
		} else {
			select {
			case client.reports <- packet:
			default:
				client.closeWithError(errors.New("闸机应答积压过多，连接已停止"))
				return
			}
		}
	}
}

func (client *GateClient) send(ctx context.Context, cmd string, data any, waitReply bool) (GatePacket, error) {
	var empty GatePacket
	if err := ctx.Err(); err != nil {
		return empty, err
	}
	raw, err := json.Marshal(data)
	if err != nil {
		return empty, err
	}
	billNo := fmt.Sprintf("%s%06d", time.Now().Format("20060102150405"), client.serial.Add(1))
	packet := GatePacket{Cmd: cmd, BillNo: billNo, Target: 33, Source: 1, Msg: commandMessage(cmd, data), Data: raw}
	var response chan GatePacket
	if waitReply {
		response = make(chan GatePacket, 1)
		client.mu.Lock()
		client.pending[billNo] = response
		client.mu.Unlock()
		defer func() {
			client.mu.Lock()
			delete(client.pending, billNo)
			client.mu.Unlock()
		}()
	}

	client.writeMu.Lock()
	select {
	case <-client.done:
		err = client.connectionError()
	default:
		client.conn.SetWriteDeadline(time.Now().Add(2 * time.Second))
		err = client.encoder.Encode(packet)
	}
	client.writeMu.Unlock()
	if err != nil {
		client.closeWithError(err)
		return empty, err
	}
	if !waitReply {
		return empty, nil
	}
	deadline := time.NewTimer(2 * time.Second)
	defer deadline.Stop()
	select {
	case reply := <-response:
		if reply.Cmd != cmd || reply.BillNo != billNo {
			return empty, errors.New("闸机应答与请求不匹配")
		}
		if reply.Code != nil && *reply.Code != 200 {
			return empty, fmt.Errorf("闸机拒绝 %s，code=%d，%s", cmd, *reply.Code, reply.Msg)
		}
		return reply, nil
	case <-deadline.C:
		return empty, fmt.Errorf("等待 %s 应答超时", cmd)
	case <-ctx.Done():
		return empty, ctx.Err()
	case <-client.done:
		return empty, client.connectionError()
	}
}

func commandMessage(cmd string, data any) string {
	switch cmd {
	case "REG_CLIENT":
		return "Client Regist"
	case "HEART_BEAT":
		return "Heartbeat"
	case "QUERY_DOOR_STATUS":
		return "Query Door Status"
	case "QUERY_PASS_MODEL":
		return "Query Pass Model"
	case "OPEN_DOOR":
		if items, ok := data.([]map[string]int); ok && len(items) == 1 && items[0]["status"] == 1 {
			return "OPEN"
		}
		return "CLOSE"
	case "SET_LED_STATUS":
		return "Set LED Status"
	case "PLAY_BUZZER":
		return "Play Buzzer"
	case "SET_PASS_MODEL":
		return "Set Pass Model"
	case "SET_PASS_DIRECT":
		return "Set Pass Direct"
	case "START_FR":
		return "Start FR"
	case "CLEAR_ALARM":
		return "Clear Alarm"
	default:
		return ""
	}
}

func (client *GateClient) Request(ctx context.Context, cmd string, data any) (GatePacket, error) {
	return client.send(ctx, cmd, data, true)
}

func (client *GateClient) Command(ctx context.Context, cmd string, data any) error {
	_, err := client.send(ctx, cmd, data, false)
	return err
}

func (client *GateClient) ConfirmDoor(ctx context.Context, expected int) error {
	reply, err := client.Request(ctx, "QUERY_DOOR_STATUS", map[string]any{})
	if err != nil {
		return err
	}
	var doors []struct {
		Door   int `json:"door"`
		Status int `json:"status"`
	}
	if err := json.Unmarshal(reply.Data, &doors); err != nil || len(doors) != 1 || doors[0].Door != 1 {
		return errors.New("闸机未返回有效的单门状态")
	}
	if doors[0].Status != expected {
		return fmt.Errorf("门状态为 %d，预期为 %d", doors[0].Status, expected)
	}
	return nil
}
