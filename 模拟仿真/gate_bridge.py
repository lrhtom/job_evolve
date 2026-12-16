import argparse
import asyncio
import base64
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
import signal
import sys
import time
import urllib.parse
import webbrowser
from aiohttp import web, WSMsgType

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TCP_PORTS = (17001, 18002)
HTTP_HOST = "127.0.0.1"
HTTP_PORT = 18080
LOCAL_TZ = timezone(timedelta(hours=8))
JWT_SECRET = b"egate-prioticket-local-sim-secret"


def now_billno() -> str:
    return datetime.now().strftime("%Y%m%d%H%M%S%f")[:17]


def now_hms() -> str:
    return datetime.now().strftime("%H:%M:%S")


def now_rfc3339(dt: datetime = None) -> str:
    target = dt or datetime.now(LOCAL_TZ)
    if target.tzinfo is None:
        target = target.replace(tzinfo=LOCAL_TZ)
    return target.isoformat(timespec="seconds")


def _b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _make_mock_jwt(client_id: str, scope: str, ttl_seconds: int = 3600) -> tuple[str, int]:
    now_ts = int(time.time())
    exp_ts = now_ts + ttl_seconds
    header = _b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload = _b64url(json.dumps({
        "iss": "https://securetoken.google.com/prioticket-93ef3",
        "aud": "prioticket-93ef3",
        "sub": client_id,
        "scope": scope,
        "iat": now_ts,
        "exp": exp_ts,
    }, separators=(",", ":")).encode("utf-8"))
    sig = _b64url(hmac.new(JWT_SECRET, f"{header}.{payload}".encode("ascii"), hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}", exp_ts


def _default_prio_tickets() -> dict:
    """内置 PrioTicket Supplier API V3.2 仿真票库（涵盖有效/已使用/早到/过期/CITYCARD）。"""
    created_at = "2026-12-03T08:00:00+08:00"
    specs = [
        ("3001460712961757", "PENDING", "VOUCHER", "1508", "Singapore Smart Gate Adult Entry", 1, True),
        ("3001460712961888", "ALREADY_REDEEMED", "VOUCHER", "1508", "Singapore Smart Gate Adult Entry", 0, False),
        ("3001460712961999", "TOO_EARLY", "PASS", "1509", "Early Window Entry Pass (需 force_entry)", 1, False),
        ("3001460712961666", "EXPIRED", "VOUCHER", "1510", "Expired Exhibition Ticket", 0, False),
        ("3001460712961555", "PENDING", "CITYCARD", "1511", "Singapore Tourist CityCard (必传 user_id)", 2, False),
        ("SG20261202", "PENDING", "VOUCHER", "1512", "Default QR Quick Test Ticket", 1, False),
    ]
    tickets = {}
    for code, status, rtype, pid, title, credit, has_dur in specs:
        tickets[code] = {
            "passcode": code,
            "supplier_id": "145",
            "supplier_name": "Singapore Smart Gate Venue",
            "travel_date": now_rfc3339(),
            "transaction_reference": "INIT_MOCK_REF",
            "booking_transaction_type": "Direct",
            "booking_language": "en",
            "booking_currency": "SGD",
            "redeem_status": status,
            "redeem_type": rtype,
            "redeem_date_time_first": created_at if status == "ALREADY_REDEEMED" else "",
            "redeem_date_time_latest": created_at if status == "ALREADY_REDEEMED" else "",
            "redeem_has_duration": has_dur,
            "redeem_count": 1 if status == "ALREADY_REDEEMED" else 0,
            "product_details": {
                "product_id": pid,
                "product_title": title,
                "product_valid_from": created_at,
                "product_valid_till": "2026-12-31T23:59:59+08:00",
                "product_currency": "SGD",
                "product_type_details": [{
                    "product_type_id": f"PT_{pid}",
                    "product_type": "ADULT",
                    "product_quantity": max(1, credit),
                    "product_pax": max(1, credit),
                    "product_credit": credit,
                }],
            },
            "created": created_at,
            "modified": created_at,
        }
        if has_dur:
            tickets[code]["redeem_duration_details"] = {
                "redeem_duration_start": "",
                "redeem_duration_end": "",
                "redeem_duration_total": 86400,
                "redeem_duration_remaining": 86400,
            }
    return tickets


def extract_json_objects(buffer: str):
    """从流缓冲中提取所有完整的顶级 JSON 对象，保留未闭合半包。"""
    objs = []
    depth = 0
    in_str = False
    escape = False
    start = -1

    for i, ch in enumerate(buffer):
        if in_str:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == '"':
                in_str = False
            continue

        if ch == '"':
            in_str = True
        elif ch == "{":
            if depth == 0:
                start = i
            depth += 1
        elif ch == "}":
            if depth > 0:
                depth -= 1
                if depth == 0 and start != -1:
                    objs.append(buffer[start : i + 1])
                    start = -1

    remainder = buffer[start:] if (depth > 0 and start != -1) else ""
    return objs, remainder


class GateSimulatorServer:
    def __init__(self, http_port: int = HTTP_PORT, tcp_ports: tuple[int, ...] = TCP_PORTS):
        self.http_port = http_port
        self.tcp_ports = tcp_ports
        self.tcp_clients: set[asyncio.StreamWriter] = set()
        self.ws_clients: set[web.WebSocketResponse] = set()
        self.state = self._default_state()
        self._tcp_servers: list[asyncio.AbstractServer] = []
        self.prio_tokens: dict[str, dict] = {}
        self.prio_tickets: dict[str, dict] = _default_prio_tickets()

    @staticmethod
    def _default_state(layout: str = "dual"):
        state = {
            "layout": layout,
            "doors": {
                "1": {"door": 1, "status": 0, "direct": 1, "fr_mode": 1},
                "2": {"door": 2, "status": 0, "direct": 1, "fr_mode": 1},
            },
            "leds": {"1": 1, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 2, "8": 0},
            "pass_model": {"enter_mode": 1, "fr_mode": 2, "exit_mode": 1, "exit_fr_mode": 2},
            "pass_direct": 1,
            "alarm": {"mantrap": False, "break_in": False, "safety_zone": False, "safety_zone_a": False, "safety_zone_b": False},
            "counts": {
                "1": {"doorId": 1, "enterTotal": 0, "leaveTotal": 0},
                "2": {"doorId": 2, "enterTotal": 0, "leaveTotal": 0},
                "area1": 0,
                "area2": 0,
            },
            "fr": {"active": False, "mode": 1, "door_id": 1, "label": "STANDBY"},
        }
        if layout == "single":
            del state["doors"]["2"]
            del state["counts"]["2"]
            state["doors"]["1"]["close_blocked"] = False
            state["leds"] = {"1": 1, "2": 0}
            state["pass_model"].update(fr_mode=1, exit_fr_mode=1)
        return state

    def snapshot(self):
        return {
            "type": "state",
            "tcpCount": len(self.tcp_clients),
            "state": self.state,
            "prioTickets": {
                k: {
                    "passcode": v["passcode"],
                    "redeem_status": v["redeem_status"],
                    "redeem_type": v["redeem_type"],
                    "redeem_count": v["redeem_count"],
                    "product_title": v["product_details"]["product_title"],
                    "credit": v["product_details"]["product_type_details"][0]["product_credit"],
                }
                for k, v in self.prio_tickets.items()
            },
        }

    async def broadcast_ws(self, payload: dict):
        if not self.ws_clients:
            return
        text = json.dumps(payload, ensure_ascii=False)
        stale = []
        for ws in list(self.ws_clients):
            try:
                await ws.send_str(text)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.ws_clients.discard(ws)

    async def broadcast_tcp(self, packet: dict):
        raw = json.dumps(packet, ensure_ascii=False)
        data = raw.encode("utf-8")
        stale = []
        for writer in list(self.tcp_clients):
            try:
                writer.write(data)
                await writer.drain()
            except Exception:
                stale.append(writer)
        for w in stale:
            self.tcp_clients.discard(w)

        await self.broadcast_ws({
            "type": "log",
            "dir": "EV → IPC",
            "time": now_hms(),
            "cmd": packet.get("cmd", ""),
            "payload": packet,
        })

    async def apply_ipc_command(self, pkt: dict, origin: str = "TCP"):
        """处理上位机下发给 EV(33) 的指令，更新 3D 状态并构造响应（若有）。"""
        cmd = pkt.get("cmd", "")
        billno = pkt.get("billno") or now_billno()
        data = pkt.get("data")
        state = self.state

        await self.broadcast_ws({
            "type": "log",
            "dir": f"IPC → EV ({origin})",
            "time": now_hms(),
            "cmd": cmd,
            "payload": pkt,
        })
        if state is not self.state:
            return None

        response = None

        if cmd == "OPEN_DOOR":
            items = data if isinstance(data, list) else ([data] if isinstance(data, dict) else [])
            for item in items:
                d_id = str(item.get("door", 1))
                door = state["doors"].get(d_id)
                if door is None:
                    continue
                status = int(item.get("status", 0))
                if state["layout"] == "single":
                    blocked = status == 0 and door["status"] == 1 and state["alarm"]["safety_zone_a"]
                    door["close_blocked"] = blocked
                    if blocked:
                        continue
                door["status"] = status
                door["direct"] = int(item.get("direct", 1))
                if "fr_mode" in item:
                    door["fr_mode"] = int(item["fr_mode"])

        elif cmd == "QUERY_DOOR_STATUS":
            response = {
                "cmd": "QUERY_DOOR_STATUS",
                "billno": billno,
                "target": 1,
                "source": 33,
                "msg": "Query Door Status",
                "data": [
                    {key: door[key] for key in ("door", "status", "direct")}
                    for door in self.state["doors"].values()
                ],
            }

        elif cmd == "SET_LED_STATUS":
            items = data if isinstance(data, list) else ([data] if isinstance(data, dict) else [])
            for item in items:
                led_id = str(item.get("led", 1))
                if led_id in self.state["leds"]:
                    self.state["leds"][led_id] = int(item.get("status", 0))

        elif cmd == "QUERY_PASS_MODEL":
            response = {
                "cmd": "QUERY_PASS_MODEL",
                "billno": billno,
                "target": 1,
                "source": 33,
                "msg": "Query Pass Model",
                "data": dict(self.state["pass_model"]),
            }

        elif cmd == "SET_PASS_MODEL" and isinstance(data, dict):
            for k in ("enter_mode", "fr_mode", "exit_mode", "exit_fr_mode"):
                if k in data and data[k] is not None:
                    self.state["pass_model"][k] = int(data[k])

        elif cmd == "SET_PASS_DIRECT" and isinstance(data, dict):
            if "direct" in data:
                self.state["pass_direct"] = int(data["direct"])

        elif cmd == "PLAY_BUZZER" and isinstance(data, dict):
            voice = int(data.get("voice", 0))
            await self.broadcast_ws({"type": "buzzer", "voice": voice})

        elif cmd == "START_FR":
            mode = data.get("mode", data.get("data", 1)) if isinstance(data, dict) else 1
            door_id = int(data.get("door_id", 1)) if isinstance(data, dict) else 1
            self.state["fr"] = {
                "active": mode != 1040385,
                "mode": mode,
                "door_id": door_id,
                "label": f"MODE {mode}",
            }
            await self.broadcast_ws({"type": "fr_pulse", "mode": mode, "door_id": door_id})

        elif cmd == "CLEAR_ALARM":
            occupied = state["layout"] == "single" and state["alarm"]["safety_zone_a"]
            state["alarm"] = {"mantrap": False, "break_in": False, "safety_zone": occupied, "safety_zone_a": occupied, "safety_zone_b": False}
            # 通知 Demo 与前端清除报警
            await self.broadcast_tcp({
                "cmd": "EVENT_CLEAN",
                "billno": now_billno(),
                "target": 1,
                "source": 33,
                "msg": "Event Clean",
                "data": {},
            })

        elif cmd == "HEART_BEAT":
            response = {
                "cmd": "HEART_BEAT",
                "billno": billno,
                "target": 1,
                "source": 33,
                "code": 200,
                "msg": "Heartbeat",
                "data": {},
            }

        elif cmd == "REG_CLIENT":
            response = {
                "cmd": "REG_CLIENT",
                "billno": billno,
                "target": 1,
                "source": 33,
                "code": 200,
                "msg": "Client Registered",
                "data": {"status": "ok"},
            }

        await self.broadcast_ws(self.snapshot())
        return response

    async def handle_tcp_client(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        peer = writer.get_extra_info("peername")
        self.tcp_clients.add(writer)
        print(f"[{now_hms()}] [TCP+] 客户端已接入: {peer} (当前连接数: {len(self.tcp_clients)})")
        await self.broadcast_ws(self.snapshot())

        buf = ""
        try:
            while True:
                chunk = await reader.read(65536)
                if not chunk:
                    break
                buf += chunk.decode("utf-8", errors="replace")
                objs, buf = extract_json_objects(buf)
                for raw_json in objs:
                    try:
                        pkt = json.loads(raw_json)
                    except json.JSONDecodeError as ex:
                        print(f"[{now_hms()}] [TCP!] JSON解析失败: {ex}")
                        continue
                    resp = await self.apply_ipc_command(pkt, origin="TCP")
                    if resp:
                        writer.write(json.dumps(resp, ensure_ascii=False).encode("utf-8"))
                        await writer.drain()
                        await self.broadcast_ws({
                            "type": "log",
                            "dir": "EV → IPC",
                            "time": now_hms(),
                            "cmd": resp["cmd"],
                            "payload": resp,
                        })
        except asyncio.CancelledError:
            pass
        except Exception as ex:
            print(f"[{now_hms()}] [TCP!] 连接异常 {peer}: {ex}")
        finally:
            self.tcp_clients.discard(writer)
            try:
                writer.close()
                await writer.wait_closed()
            except Exception:
                pass
            print(f"[{now_hms()}] [TCP-] 客户端断开: {peer} (剩余连接数: {len(self.tcp_clients)})")
            await self.broadcast_ws(self.snapshot())

    async def handle_ws(self, request: web.Request):
        ws = web.WebSocketResponse()
        await ws.prepare(request)
        self.ws_clients.add(ws)
        await ws.send_str(json.dumps(self.snapshot(), ensure_ascii=False))

        try:
            async for msg in ws:
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    data = json.loads(msg.data)
                except json.JSONDecodeError:
                    continue

                action = data.get("action")
                if action in ("ipc_cmd", "ev_event") and data.get("layout", self.state["layout"]) != self.state["layout"]:
                    continue
                if action == "ipc_cmd" and isinstance(data.get("packet"), dict):
                    resp = await self.apply_ipc_command(data["packet"], origin="3D控制台")
                    if resp:
                        await self.broadcast_ws({
                            "type": "log",
                            "dir": "EV → IPC",
                            "time": now_hms(),
                            "cmd": resp["cmd"],
                            "payload": resp,
                        })

                elif action == "ev_event" and isinstance(data.get("packet"), dict):
                    pkt = data["packet"]
                    cmd = pkt.get("cmd", "")
                    event_data = pkt.get("data")
                    if self.state["layout"] == "single" and isinstance(event_data, dict):
                        door_id = event_data.get("door", event_data.get("doorId"))
                        if door_id is not None and str(door_id) not in self.state["doors"]:
                            continue
                    # 根据事件更新本地镜像状态
                    if cmd == "EVENT_MANTRAP":
                        self.state["alarm"]["mantrap"] = True
                    elif cmd in ("EVENT_BREAK_IN", "EVENT_INTRUSION"):
                        self.state["alarm"]["break_in"] = True
                    elif cmd == "EVENT_SAFETY_ZONE_OCCUPIED":
                        door_no = int((pkt.get("data") or {}).get("door", 1)) if isinstance(pkt.get("data"), dict) else 1
                        if door_no == 2:
                            self.state["alarm"]["safety_zone_b"] = True
                        else:
                            self.state["alarm"]["safety_zone_a"] = True
                        self.state["alarm"]["safety_zone"] = bool(self.state["alarm"]["safety_zone_a"] or self.state["alarm"]["safety_zone_b"])
                    elif cmd == "EVENT_SAFETY_ZONE_CLEARED":
                        door_no = int((pkt.get("data") or {}).get("door", 1)) if isinstance(pkt.get("data"), dict) else 1
                        if door_no == 2:
                            self.state["alarm"]["safety_zone_b"] = False
                        else:
                            self.state["alarm"]["safety_zone_a"] = False
                        self.state["alarm"]["safety_zone"] = bool(self.state["alarm"]["safety_zone_a"] or self.state["alarm"]["safety_zone_b"])
                    elif cmd == "EVENT_CLEAN":
                        self.state["alarm"]["mantrap"] = False
                        self.state["alarm"]["break_in"] = False
                    elif cmd == "EVENT_COUNT_SYNC" and isinstance(pkt.get("data"), dict):
                        d = pkt["data"]
                        did = str(d.get("doorId", 1))
                        if did in self.state["counts"]:
                            self.state["counts"][did] = {
                                "doorId": int(did),
                                "enterTotal": int(d.get("enterTotal", 0)),
                                "leaveTotal": int(d.get("leaveTotal", 0)),
                            }
                    elif cmd == "EVENT_AREA_PERSON_COUNT" and isinstance(pkt.get("data"), list):
                        for item in pkt["data"]:
                            if item.get("area") == 1:
                                self.state["counts"]["area1"] = int(item.get("count", 0))
                            elif item.get("area") == 2:
                                self.state["counts"]["area2"] = int(item.get("count", 0))

                    await self.broadcast_tcp(pkt)
                    await self.broadcast_ws(self.snapshot())

                elif action == "set_gate_layout":
                    layout = data.get("layout")
                    if layout not in ("single", "dual"):
                        continue
                    if layout != self.state["layout"]:
                        self.state = self._default_state(layout)
                    await self.broadcast_ws(self.snapshot())

                elif action == "reset_state":
                    self.state = self._default_state(self.state["layout"])
                    await self.broadcast_ws(self.snapshot())
        finally:
            self.ws_clients.discard(ws)

        return ws

    async def _log_prio_http(self, direction: str, title: str, payload: dict):
        await self.broadcast_ws({
            "type": "log",
            "dir": direction,
            "time": now_hms(),
            "cmd": title,
            "payload": payload,
        })

    def _check_bearer(self, request: web.Request):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None, web.json_response(
                {"error": "invalid_client", "error_description": "Missing Bearer access_token in Authorization header."},
                status=401,
                headers={"WWW-Authenticate": 'Bearer realm="prioticket"'},
            )
        token = auth[7:].strip()
        info = self.prio_tokens.get(token)
        if not info or info["exp"] <= time.time():
            return None, web.json_response(
                {"error": "invalid_grant", "error_description": "Access token is invalid or expired."},
                status=401,
                headers={"WWW-Authenticate": 'Bearer realm="prioticket"'},
            )
        return info, None

    async def handle_prio_token(self, request: web.Request):
        """POST /v3.2/supplier/oauth2/token - OAuth2 Client Credentials 签发 JWT。"""
        raw_body = await request.text()
        form = urllib.parse.parse_qs(raw_body)
        grant_type = (form.get("grant_type") or [""])[0]
        scope = (form.get("scope") or ["https://www.prioticketapis.com/auth/supplier.redemption"])[0]

        client_id = (form.get("client_id") or [""])[0]
        client_secret = (form.get("client_secret") or [""])[0]
        auth_hdr = request.headers.get("Authorization", "")
        if auth_hdr.startswith("Basic "):
            try:
                decoded = base64.b64decode(auth_hdr[6:].strip()).decode("utf-8")
                raw_id, raw_sec = decoded.split(":", 1)
                client_id = urllib.parse.unquote_plus(raw_id)
                client_secret = urllib.parse.unquote_plus(raw_sec)
            except Exception:
                return web.json_response(
                    {"error": "invalid_client", "error_description": "Malformed Basic Authorization header."},
                    status=401,
                    headers={"WWW-Authenticate": 'Basic realm="prioticket"'},
                )

        if not client_id or not client_secret or client_id.upper() == "INVALID":
            return web.json_response(
                {"error": "invalid_client", "error_description": "Client authentication failed."},
                status=401,
                headers={"WWW-Authenticate": 'Basic realm="prioticket"'},
            )

        if grant_type != "client_credentials":
            return web.json_response(
                {"error": "unsupported_grant_type", "error_description": "Only grant_type=client_credentials is supported."},
                status=400,
            )

        token, exp_ts = _make_mock_jwt(client_id, scope, ttl_seconds=3600)
        self.prio_tokens[token] = {"client_id": client_id, "scope": scope, "exp": exp_ts}
        resp_body = {
            "access_token": token,
            "token_type": "Bearer",
            "expires_in": 3600,
            "scope": scope,
        }
        await self._log_prio_http("HTTP → Prio V3.2", "POST /oauth2/token", {"client_id": client_id, "grant_type": grant_type})
        await self._log_prio_http("Prio V3.2 → HTTP", "200 OK (JWT)", {"token_type": "Bearer", "expires_in": 3600})
        return web.json_response(resp_body, status=200)

    async def handle_prio_status(self, request: web.Request):
        """GET /v3.2/supplier/redemption/{passcode} - 只读查票状态。"""
        _, err_resp = self._check_bearer(request)
        if err_resp:
            return err_resp
        passcode = request.match_info.get("passcode", "").strip()
        rec = self.prio_tickets.get(passcode)
        if not rec:
            await self._log_prio_http("Prio V3.2 → HTTP", f"400 INVALID_CODE ({passcode})", {"error": "INVALID_CODE"})
            return web.json_response(
                {"error": "INVALID_CODE", "error_description": f"Passcode {passcode} does not exist."},
                status=400,
            )
        payload = {"api_version": "3.2", "data": {"passcode": rec}}
        await self._log_prio_http("HTTP → Prio V3.2", f"GET /redemption/{passcode}", {"status": rec["redeem_status"]})
        return web.json_response(payload, status=200)

    async def handle_prio_redeem(self, request: web.Request):
        """POST /v3.2/supplier/redemption - 执行核销并按 V3.2 规则更新票状态。"""
        _, err_resp = self._check_bearer(request)
        if err_resp:
            return err_resp
        try:
            body = await request.json()
        except Exception:
            return web.json_response({"error": "INVALID_REQUEST", "error_description": "Invalid JSON body."}, status=400)

        redemption = (body.get("data") or {}).get("redemption") if isinstance(body, dict) else None
        if not isinstance(redemption, dict) or not redemption.get("passcode"):
            return web.json_response(
                {"error": "INVALID_REQUEST", "error_description": "Missing data.redemption.passcode."},
                status=400,
            )

        passcode = str(redemption["passcode"]).strip()
        user_id = str(redemption.get("user_id") or "").strip()
        force_entry = bool(redemption.get("force_entry", False))
        group_checkin = bool(redemption.get("group_checkin", False))
        tx_ref = str(redemption.get("transaction_reference") or "").strip()
        alt_time = redemption.get("alternative_redemption_time")

        await self._log_prio_http("HTTP → Prio V3.2", "POST /redemption", redemption)

        rec = self.prio_tickets.get(passcode)
        if not rec:
            err = {"error": "INVALID_CODE", "error_description": f"Passcode {passcode} does not exist."}
            await self._log_prio_http("Prio V3.2 → HTTP", "400 INVALID_CODE", err)
            return web.json_response(err, status=400)

        if rec["redeem_type"] == "CITYCARD" and not user_id:
            err = {"error": "INVALID_USER", "error_description": "user_id is mandatory for redeem_type=CITYCARD."}
            await self._log_prio_http("Prio V3.2 → HTTP", "400 INVALID_USER", err)
            return web.json_response(err, status=400)

        now_dt = datetime.now(LOCAL_TZ)
        redeem_dt = now_dt
        if alt_time:
            try:
                parsed = datetime.fromisoformat(str(alt_time).replace("Z", "+00:00"))
                if parsed.tzinfo is None or parsed > now_dt:
                    raise ValueError("must be RFC 3339 and <= server time")
                redeem_dt = parsed
            except Exception:
                err = {"error": "INVALID_ALTERNATIVE_REDEMPTION_TIME", "error_description": "Time must follow RFC 3339 and not be in the future."}
                await self._log_prio_http("Prio V3.2 → HTTP", "400 INVALID_ALT_TIME", err)
                return web.json_response(err, status=400)

        cur_status = rec["redeem_status"]
        ptype_detail = rec["product_details"]["product_type_details"][0]
        credit = int(ptype_detail.get("product_credit", 0))

        # 仅 PENDING 或 (TOO_EARLY / TOO_LATE 且 force_entry=True) 允许从未用态核销放行
        can_redeem = (cur_status == "PENDING") or (cur_status in ("TOO_EARLY", "TOO_LATE") and force_entry)
        if can_redeem:
            step = credit if (group_checkin and credit > 0) else 1
            new_credit = max(0, credit - step)
            ptype_detail["product_credit"] = new_credit
            rec["redeem_count"] += step
            ts_str = now_rfc3339(redeem_dt)
            if not rec["redeem_date_time_first"]:
                rec["redeem_date_time_first"] = ts_str
                if rec.get("redeem_has_duration") and "redeem_duration_details" in rec:
                    dur = rec["redeem_duration_details"]
                    dur["redeem_duration_start"] = ts_str
                    dur["redeem_duration_end"] = now_rfc3339(redeem_dt + timedelta(seconds=dur["redeem_duration_total"]))
            rec["redeem_date_time_latest"] = ts_str
            rec["modified"] = ts_str
            if tx_ref:
                rec["transaction_reference"] = tx_ref
            # 若仍有多次余量则回到 PENDING 供下次再刷，用尽则置 ALREADY_REDEEMED；本次响应返回 REDEEMED
            resp_rec = json.loads(json.dumps(rec))
            resp_rec["redeem_status"] = "REDEEMED"
            rec["redeem_status"] = "PENDING" if new_credit > 0 else "ALREADY_REDEEMED"
            payload = {"api_version": "3.2", "data": {"passcode": resp_rec}}
        else:
            if tx_ref:
                rec["transaction_reference"] = tx_ref
            payload = {"api_version": "3.2", "data": {"passcode": json.loads(json.dumps(rec))}}

        await self._log_prio_http("Prio V3.2 → HTTP", f"200 {payload['data']['passcode']['redeem_status']}", {
            "passcode": passcode,
            "redeem_status": payload["data"]["passcode"]["redeem_status"],
            "redeem_count": payload["data"]["passcode"]["redeem_count"],
        })
        await self.broadcast_ws(self.snapshot())
        return web.json_response(payload, status=200)

    async def handle_prio_tickets(self, request: web.Request):
        return web.json_response({"tickets": self.prio_tickets}, status=200)

    async def handle_prio_reset(self, request: web.Request):
        self.prio_tickets = _default_prio_tickets()
        await self._log_prio_http("Prio V3.2", "RESET_TICKETS", {"count": len(self.prio_tickets)})
        await self.broadcast_ws(self.snapshot())
        return web.json_response({"ok": True, "tickets": self.prio_tickets}, status=200)

    async def start(self, open_browser: bool = True):
        # 1. 启动 TCP 网关监听 (17001 & 18002)
        for port in self.tcp_ports:
            srv = await asyncio.start_server(self.handle_tcp_client, "0.0.0.0", port)
            self._tcp_servers.append(srv)
            print(f"[OK] eGate 虚拟闸机 TCP Server 已就绪 -> 0.0.0.0:{port}")

        # 2. 启动 HTTP + WebSocket + PrioTicket Supplier API V3.2 服务
        app = web.Application()
        app.router.add_get("/ws", self.handle_ws)
        app.router.add_get("/", lambda r: web.FileResponse(os.path.join(BASE_DIR, "index.html")))
        app.router.add_static("/lib", os.path.join(BASE_DIR, "lib"))
        app.router.add_post("/v3.2/supplier/oauth2/token", self.handle_prio_token)
        app.router.add_get("/v3.2/supplier/redemption/{passcode}", self.handle_prio_status)
        app.router.add_post("/v3.2/supplier/redemption", self.handle_prio_redeem)
        app.router.add_get("/api/prioticket/tickets", self.handle_prio_tickets)
        app.router.add_post("/api/prioticket/reset", self.handle_prio_reset)

        runner = web.AppRunner(app)
        await runner.setup()
        site = web.TCPSite(runner, HTTP_HOST, self.http_port)
        await site.start()

        url = f"http://{HTTP_HOST}:{self.http_port}"
        print(f"[OK] 3D 闸机控制台与 PrioTicket V3.2 API 已启动 -> {url} (API Base: {url}/v3.2/supplier)")
        print("[INFO] 提示：直接关闭此命令行窗口即可停止所有仿真服务。")

        if open_browser:
            asyncio.get_running_loop().call_later(0.4, lambda: webbrowser.open(url))

        stop_event = asyncio.Event()
        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            try:
                loop.add_signal_handler(sig, stop_event.set)
            except NotImplementedError:
                pass

        try:
            await stop_event.wait()
        except (KeyboardInterrupt, asyncio.CancelledError):
            pass
        finally:
            print("\n[EXIT] 正在关闭 3D 闸机仿真服务...")
            for srv in self._tcp_servers:
                srv.close()
            for w in list(self.tcp_clients):
                w.close()
            await runner.cleanup()


def main():
    parser = argparse.ArgumentParser(description="eGate 3D 闸机仿真网关与 PrioTicket V3.2 Web 桥接")
    parser.add_argument("--no-browser", action="store_true", help="不自动打开系统浏览器")
    parser.add_argument("--http-port", type=int, default=HTTP_PORT, help="HTTP 与 PrioTicket V3.2 端口")
    parser.add_argument("--tcp-ports", default=",".join(map(str, TCP_PORTS)), help="eGate TCP 端口列表，逗号分隔")
    args = parser.parse_args()

    tcp_ports = tuple(int(p.strip()) for p in args.tcp_ports.split(",") if p.strip())
    server = GateSimulatorServer(http_port=args.http_port, tcp_ports=tcp_ports)
    try:
        asyncio.run(server.start(open_browser=not args.no_browser))
    except OSError as ex:
        print(f"\n[ERROR] 端口启动失败（可能被占用）: {ex}")
        sys.exit(1)
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
