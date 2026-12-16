# 多房间 WebSocket 聊天室 API 文档 (MVP)

## 1. 连接说明

- **服务端地址**：`ws://localhost:8765`
- **数据格式**：UTF-8 编码的 JSON 文本帧，所有消息均为 JSON 对象且包含 `type` 字段。
- **心跳保活**：由 WebSocket 协议底层 Ping/Pong 帧自动完成（服务端默认 `ping_interval=20s`、`ping_timeout=20s`），业务 JSON 中无需额外发送心跳。

---

## 2. 客户端 → 服务端（C2S）

### 2.1 加入 / 切换房间（`join`）
建立连接后须先发送此消息加入指定房间并绑定昵称。若当前连接已在其他房间，再次发送 `join` 将自动退出旧房间并加入新房间。

```json
{
  "type": "join",
  "room": "general",
  "sender": "Alice"
}
```

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `type` | string | 是 | 固定为 `"join"` |
| `room` | string | 是 | 房间名（非空字符串，首次有人加入时自动创建） |
| `sender` | string | 是 | 用户昵称（非空字符串，当前 MVP 允许同房重名） |

---

### 2.2 发送聊天消息（`chat`）
向当前所在房间广播一条文本消息。

```json
{
  "type": "chat",
  "content": "大家好！"
}
```

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `type` | string | 是 | 固定为 `"chat"` |
| `content` | string | 是 | 消息文本（非空字符串） |

---

## 3. 服务端 → 客户端（S2C）

### 3.1 广播聊天消息（`chat`）
服务端收到 `chat` 后，补全房间名、发送者与时间戳，**仅向同房间在线客户端**广播。

```json
{
  "type": "chat",
  "room": "general",
  "sender": "Alice",
  "content": "大家好！",
  "timestamp": 1796606058
}
```

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `type` | string | 固定为 `"chat"` |
| `room` | string | 消息所属房间名（由服务端会话填充） |
| `sender` | string | 发送者昵称（由服务端会话填充） |
| `content` | string | 消息正文 |
| `timestamp` | integer | 服务端收到消息的 Unix 秒级时间戳 |

---

### 3.2 房间系统通知（`system`）
当有用户加入、离开当前房间或断开连接时，向**该房间内**在线客户端广播通知。

```json
{
  "type": "system",
  "room": "general",
  "content": "Alice 加入了房间",
  "online_count": 3,
  "timestamp": 1796606058
}
```

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `type` | string | 固定为 `"system"` |
| `room` | string | 所属房间名 |
| `content` | string | 通知描述（如加入/离开提示） |
| `online_count` | integer | 当前房间在线人数 |
| `timestamp` | integer | Unix 秒级时间戳 |

---

### 3.3 错误提示（`error`）
仅单播返回给触发错误的当前客户端。

```json
{
  "type": "error",
  "code": "NOT_JOINED",
  "message": "请先发送 join 加入房间"
}
```

| `code` 错误码 | 触发场景 |
| :--- | :--- |
| `INVALID_JSON` | 消息不是合法 JSON 对象，或 `type` 字段缺失/不支持 |
| `NOT_JOINED` | 尚未发送 `join` 加入房间就尝试发送 `chat` |
| `EMPTY_CONTENT` | `room`、`sender` 或 `content` 非字符串、为空或仅包含空白字符 |

---

## 4. 典型交互流程

1. 客户端连接 `ws://localhost:8765`。
2. 客户端发送 `{"type": "join", "room": "general", "sender": "Alice"}`。
3. 服务端向 `"general"` 房间广播 `system` 通知：`"Alice 加入了房间"`。
4. 客户端发送 `{"type": "chat", "content": "hi"}`。
5. 服务端仅向 `"general"` 房间广播 `chat` 消息（其他房间收不到）。
6. 若客户端发送 `{"type": "join", "room": "dev", "sender": "Alice"}`，服务端向 `"general"` 广播离开，向 `"dev"` 广播加入。
7. 客户端断开连接，服务端向其最后所在房间广播离开通知；若房间人数归零则回收该房间。
