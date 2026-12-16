import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from model.EGateTcpClient import EGateTcpClient
from model.PrioTicketApiClient import FORCE_RETRY_STATUSES, PASS_ALLOWED_STATUSES, PrioTicketApiClient


TEST_JSON_PATH = Path(__file__).with_name("test.json")
STANDBY_LED = [{"led": 1, "status": 1}, {"led": 2, "status": 0}]


def extract_passcode(qr_content: str) -> str:
    text = qr_content.strip()
    if not text.startswith(("http://", "https://")):
        return text
    try:
        fields = parse_qs(urlsplit(text).query)
    except ValueError:
        return ""
    for key in ("passcode", "token", "code"):
        if fields.get(key):
            return fields[key][0].strip()
    return ""


def ticket_status(response: dict) -> str:
    return response.get("data", {}).get("passcode", {}).get("redeem_status") or response.get("error", "UNKNOWN")


def check_ticket(prio: PrioTicketApiClient, event: dict, approve_force_entry: bool = False) -> bool:
    data, billno = event.get("data"), event.get("billno")
    if event.get("cmd") != "EVENT_QR_CODE" or not billno or not isinstance(data, dict):
        return False
    raw = data.get("qr_code_content")
    if not isinstance(raw, str):
        return False
    passcode = extract_passcode(raw)
    if not passcode:
        return False

    print(f"  [Prio API] 预查 {ticket_status(prio.get_status(passcode))}")
    status = ticket_status(prio.redeem(passcode, tx_ref=billno))
    if status in FORCE_RETRY_STATUSES and approve_force_entry:
        status = ticket_status(prio.redeem(passcode, tx_ref=f"{billno}_F", force_entry=True))
    print(f"  [Prio API] 核销结果 {status}")
    return status in PASS_ALLOWED_STATUSES


def safety_area_cleared(occupied: set[int], event: dict) -> bool:
    data = event.get("data")
    if not isinstance(data, dict) or data.get("door") != 1:
        return False
    zone = data.get("zone")
    if type(zone) is not int or zone < 1:
        return False
    command = event.get("cmd")
    if command == "EVENT_SAFETY_ZONE_OCCUPIED":
        occupied.add(zone)
    elif command == "EVENT_SAFETY_ZONE_CLEARED" and zone in occupied:
        occupied.remove(zone)
        return not occupied
    return False


def run_replay(prio: PrioTicketApiClient, scenarios: list[dict]) -> None:
    print(f"[场景回放] 目标 API: {prio.base_url}（连不通时自动回退本地 Mock）")
    for scenario in scenarios:
        print(f"\n=== {scenario['name']} ===")
        direction = scenario.get("direction", 1)
        if direction not in (1, 2):
            raise ValueError(f"不支持的通行方向 {direction!r}")
        qr = scenario.get("ev_qr_event")
        allowed = direction == 2
        if qr:
            allowed = check_ticket(prio, qr, scenario.get("approve_force_entry", False))
        if "expect_pass" in scenario and allowed != scenario["expect_pass"]:
            raise RuntimeError("放行结果与场景预期不符")
        if not allowed:
            print("  [回放结果] 拒绝放行。")
            continue

        occupied: set[int] = set()
        for event in scenario.get("ev_pass_events", []):
            if safety_area_cleared(occupied, event):
                print("  [回放结果] 放行后观察到安全区占用和清空，可以关门。")
                break
        else:
            raise RuntimeError("回放缺少匹配的安全区占用和清空事件，已停止后续场景")


def wait_for_clear(gate: EGateTcpClient, occupied: set[int], timeout: float) -> None:
    deadline = time.monotonic() + timeout
    remaining = timeout
    try:
        while remaining > 0:
            event = gate.receive_event(remaining)
            if safety_area_cleared(occupied, event):
                return
            remaining = deadline - time.monotonic()
    except TimeoutError as error:
        raise RuntimeError("等待安全区清空超时，已停止后续操作") from error
    raise RuntimeError("等待安全区清空超时，已停止后续操作")


def reset_sim_tickets(base_url: str) -> None:
    parts = urlsplit(base_url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        return
    reset_url = f"{parts.scheme}://{parts.netloc}/api/prioticket/reset"
    req = urllib.request.Request(reset_url, data=b"", method="POST")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status == 200:
                print(f"[Prio API] 已重置仿真测试票库 -> {reset_url}")
    except (urllib.error.URLError, TimeoutError, OSError) as err:
        print(f"[Prio API] 跳过票库重置（{err}）")


def run_live(
    gate: EGateTcpClient,
    prio: PrioTicketApiClient,
    pass_timeout: float,
    *,
    max_events: int = 0,
    approve_force_entry: bool = False,
) -> None:
    gate.request("REG_CLIENT", {"client_id": "IPC_SINGLE_GATE_01"})
    gate.request("HEART_BEAT", {})
    gate.confirm_single_door(0)
    gate.send_cmd("SET_LED_STATUS", STANDBY_LED)
    print(f"[实时联调] 等待 3D 仿真扫码，PrioTicket API: {prio.base_url}")

    occupied: set[int] = set()
    handled = 0
    while max_events <= 0 or handled < max_events:
        try:
            event = gate.receive_event(timeout=30)
        except TimeoutError:
            gate.request("HEART_BEAT", {})
            continue
        if event.get("cmd") != "EVENT_QR_CODE":
            safety_area_cleared(occupied, event)
            continue
        if occupied:
            print("  [单门] 安全区仍占用，暂缓核销。")
            continue

        gate.confirm_single_door(0)
        if not check_ticket(prio, event, approve_force_entry=approve_force_entry):
            gate.send_cmd("SET_LED_STATUS", [{"led": 1, "status": 2}, {"led": 2, "status": 2}])
            gate.send_cmd("PLAY_BUZZER", {"voice": 4})
            time.sleep(0.2)
            gate.send_cmd("SET_LED_STATUS", STANDBY_LED)
            print("  [单门] 拒绝放行。")
            handled += 1
            continue

        gate.send_cmd("OPEN_DOOR", [{"door": 1, "status": 1, "direct": 1}])
        gate.confirm_single_door(1)
        gate.send_cmd("SET_LED_STATUS", [{"led": 1, "status": 1}, {"led": 2, "status": 1}])
        gate.send_cmd("PLAY_BUZZER", {"voice": 3})
        wait_for_clear(gate, occupied, pass_timeout)
        gate.send_cmd("OPEN_DOOR", [{"door": 1, "status": 0, "direct": 1}])
        gate.confirm_single_door(0)
        gate.send_cmd("SET_LED_STATUS", STANDBY_LED)
        print("  [单门] 安全区已清空，确认 1 号门关闭。")
        handled += 1


def run_single_door_flow(
    test_data: dict,
    *,
    live: bool = False,
    pass_timeout: float = 30.0,
    http_base: str | None = None,
    tcp_port: int | None = None,
    reset_tickets: bool = False,
    max_events: int = 0,
    approve_force_entry: bool = False,
) -> None:
    meta = test_data["meta"]
    api_cfg = dict(meta["prioticket_api"])
    if http_base:
        api_cfg["base_url"] = http_base
    if reset_tickets:
        reset_sim_tickets(api_cfg["base_url"])

    prio = PrioTicketApiClient(api_cfg, test_data["mock_prioticket_db"].copy())
    if not live:
        run_replay(prio, test_data["scenarios"])
        return

    tcp = dict(meta["egate_tcp"])
    if tcp_port is not None:
        tcp["port"] = tcp_port
    gate = EGateTcpClient(tcp["host"], tcp["port"], tcp["ipc_addr"], tcp["ev_addr"])
    gate.connect()
    try:
        run_live(
            gate,
            prio,
            pass_timeout,
            max_events=max_events,
            approve_force_entry=approve_force_entry,
        )
    finally:
        gate.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="单门联调，优先调用本地 3D 仿真 PrioTicket V3.2 API。")
    parser.add_argument("--live", action="store_true", help="连接 3D 仿真网关，处理实时扫码和安全区事件。")
    parser.add_argument("--http-base", help="覆盖 test.json 中的 PrioTicket API Base URL。")
    parser.add_argument("--tcp-port", type=int, help="覆盖 test.json 中的 eGate TCP 端口。")
    parser.add_argument("--reset-tickets", action="store_true", help="运行前重置 3D 仿真内置测试票库。")
    parser.add_argument("--max-events", type=int, default=0, help="实时模式下最多处理几次扫码后退出（0=持续监听）。")
    parser.add_argument("--force-entry", action="store_true", help="实时模式下遇到 TOO_EARLY / TOO_LATE 自动加 force_entry=true 重试。")
    args = parser.parse_args()
    try:
        test_data = json.loads(TEST_JSON_PATH.read_text(encoding="utf-8"))
        run_single_door_flow(
            test_data,
            live=args.live,
            http_base=args.http_base,
            tcp_port=args.tcp_port,
            reset_tickets=args.reset_tickets,
            max_events=args.max_events,
            approve_force_entry=args.force_entry,
        )
    except KeyboardInterrupt:
        print("\n已停止单门联调。")
    except (OSError, RuntimeError, ValueError, KeyError) as error:
        print(f"联调失败：{error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
