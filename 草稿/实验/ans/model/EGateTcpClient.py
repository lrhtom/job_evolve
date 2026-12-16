import codecs
import json
import socket
import time
from collections import deque
from datetime import datetime

from .BaseCommand import BaseCommand


def _extract_json_objects(buffer: str) -> tuple[list[str], str]:
    """从 TCP 字节流解码后的缓冲区提取完整 JSON 对象。"""
    objects = []
    start = None
    depth = 0
    in_string = escaped = False
    for index, char in enumerate(buffer):
        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
        elif char == "{":
            if depth == 0:
                start = index
            depth += 1
        elif char == "}" and depth:
            depth -= 1
            if depth == 0:
                objects.append(buffer[start:index + 1])
                start = None
        elif char == '"' and depth:
            in_string = True
    return objects, buffer[start:] if start is not None else ""


class EGateTcpClient:
    """同步 TCP 客户端，按流水匹配应答并暂存闸机主动事件。"""

    def __init__(self, host: str, port: int, ipc_addr: int = 1, ev_addr: int = 33):
        self.host = host
        self.port = port
        self.ipc_addr = ipc_addr
        self.ev_addr = ev_addr
        self.sock: socket.socket | None = None
        self._buffer = ""
        self._decoder = codecs.getincrementaldecoder("utf-8")()
        self._packets: deque[dict] = deque()
        self._events: deque[dict] = deque()
        self._last_bill_ms = 0

    def connect(self) -> None:
        self.close()
        self.sock = socket.create_connection((self.host, self.port), timeout=2.0)
        print(f"[eGate TCP] 已连接 {self.host}:{self.port}")

    def close(self) -> None:
        sock, self.sock = self.sock, None
        self._buffer = ""
        self._decoder.reset()
        self._packets.clear()
        self._events.clear()
        if sock is not None:
            sock.close()

    def _socket(self) -> socket.socket:
        if self.sock is None:
            raise ConnectionError("eGate TCP 尚未连接")
        return self.sock

    def _next_billno(self) -> str:
        self._last_bill_ms = max(time.time_ns() // 1_000_000, self._last_bill_ms + 1)
        seconds, milliseconds = divmod(self._last_bill_ms, 1000)
        return f"{datetime.fromtimestamp(seconds):%Y%m%d%H%M%S}{milliseconds:03d}"

    def _next_packet(self, deadline: float) -> dict:
        sock = self._socket()
        while not self._packets:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("等待 eGate TCP 报文超时")
            sock.settimeout(remaining)
            chunk = sock.recv(65536)
            if not chunk:
                raise ConnectionError("eGate 已关闭 TCP 连接")
            self._buffer += self._decoder.decode(chunk)
            frames, self._buffer = _extract_json_objects(self._buffer)
            self._packets.extend(json.loads(frame) for frame in frames)
        return self._packets.popleft()

    def _is_event(self, packet: dict) -> bool:
        cmd = packet.get("cmd")
        return isinstance(cmd, str) and cmd.startswith("EVENT_") and self._is_from_gate(packet)

    def _is_from_gate(self, packet: dict) -> bool:
        return packet.get("source") == self.ev_addr and packet.get("target") == self.ipc_addr

    def send_cmd(self, cmd: str, data, msg: str | None = None, wait_reply: bool = False) -> list[dict]:
        sock = self._socket()
        billno = self._next_billno()
        request = BaseCommand(cmd, billno, self.ev_addr, self.ipc_addr, msg, data)
        raw = request.to_json()
        print(f"  [IPC -> EV] {raw}")
        sock.settimeout(2.0)
        sock.sendall(raw.encode("utf-8"))
        if not wait_reply:
            return []
        return [self._wait_reply(cmd, billno)]

    def _wait_reply(self, cmd: str, billno: str) -> dict:
        deadline = time.monotonic() + 2.0
        try:
            while time.monotonic() < deadline:
                packet = self._next_packet(deadline)
                if self._is_event(packet):
                    self._events.append(packet)
                elif self._is_from_gate(packet) and packet.get("cmd") == cmd and packet.get("billno") == billno:
                    print(f"  [EV -> IPC] {json.dumps(packet, ensure_ascii=False)}")
                    return packet
        except TimeoutError as error:
            raise TimeoutError(f"等待 {cmd} 应答超时（billno={billno}）") from error
        raise TimeoutError(f"等待 {cmd} 应答超时（billno={billno}）")

    def request(self, cmd: str, data: dict) -> dict:
        reply = self.send_cmd(cmd, data, wait_reply=True)[0]
        if reply.get("code", 200) != 200:
            raise RuntimeError(f"eGate 拒绝执行 {cmd}（code={reply['code']}）")
        return reply

    def confirm_single_door(self, expected_status: int) -> None:
        doors = self.request("QUERY_DOOR_STATUS", {}).get("data")
        if not isinstance(doors, list) or len(doors) != 1:
            raise RuntimeError("当前网关未返回单门状态，请先在 3D 页面切到单门模式")
        door = doors[0]
        if not isinstance(door, dict) or type(door.get("door")) is not int or door["door"] != 1:
            raise RuntimeError("单门状态应答缺少 1 号门")
        status = door.get("status")
        if type(status) is not int or status != expected_status:
            label = "关闭" if expected_status == 0 else "开启"
            raise RuntimeError(f"1 号门未确认{label}，已停止后续操作（状态={status!r}）")

    def receive_event(self, timeout: float) -> dict:
        if self._events:
            return self._events.popleft()
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            packet = self._next_packet(deadline)
            if self._is_event(packet):
                return packet
        raise TimeoutError("等待闸机主动事件超时")
