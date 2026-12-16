import json
import os
from datetime import datetime, timezone, timedelta

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEST_JSON_PATH = os.path.join(BASE_DIR, "test.json")
VALID_GATE_PASSCODE = "SG20261202"


def make_billno(seq: int) -> str:
    tz = timezone(timedelta(hours=8))
    return datetime.now(tz).strftime("%Y%m%d%H%M%S") + f"{seq:03d}"


def build_mock_data() -> dict:
    """构造单门流程测试所需的全量 Mock 数据（含 PrioTicket 票库与 eGate 单门事件流）。"""
    return {
        "meta": {
            "description": "单门闸机电子票核销入园/出闸全流程 Mock 数据",
            "egate_tcp": {"host": "127.0.0.1", "port": 18002, "ipc_addr": 1, "ev_addr": 33},
            "prioticket_api": {
                # 优先连接本地 3D 仿真内置的 PrioTicket V3.2 服务端；
                # 若切换真实远程测试环境，改为: "https://test-api.prioticket.com/v3.2/supplier"
                "base_url": "http://127.0.0.1:18080/v3.2/supplier",
                "client_id": "MOCK_CLIENT_ID",
                "client_secret": "MOCK_CLIENT_SECRET",
                "api_key": "MOCK_API_KEY",
                "mock_token_response": {
                    "access_token": "mock.jwt.token.supplier.v32",
                    "token_type": "Bearer",
                    "expires_in": 3600,
                    "scope": "https://www.prioticketapis.com/auth/supplier.redemption",
                },
            },
        },
        # Mock PrioTicket 云端票库（当真实 API 不可用时用于模拟 /redemption/{passcode} 与 /redemption 返回）
        "mock_prioticket_db": {
            VALID_GATE_PASSCODE: {
                "passcode": VALID_GATE_PASSCODE,
                "supplier_id": "145",
                "supplier_name": "Singapore Smart Gate Attraction",
                "redeem_status": "PENDING",
                "redeem_type": "VOUCHER",
                "redeem_count": 0,
                "force_entry_allowed": False,
                "product_title": "Single Gate Adult Entry Ticket",
            },
            "3001460712961999": {
                "passcode": "3001460712961999",
                "supplier_id": "145",
                "supplier_name": "Singapore Smart Gate Attraction",
                "redeem_status": "TOO_EARLY",
                "redeem_type": "PASS",
                "redeem_count": 0,
                "force_entry_allowed": True,
                "product_title": "Early Arrival Test Pass",
            },
        },
        # 单门全流程测试用例序列
        "scenarios": [
            {
                "id": "case_1_normal_enter",
                "name": "场景1：单门正向扫码核销入园（有效票 REDEEMED -> 开1号门 -> 安全区占用/清空 -> 关门复位）",
                "direction": 1,
                "approve_force_entry": False,
                "expect_pass": True,
                "ev_qr_event": {
                    "cmd": "EVENT_QR_CODE",
                    "billno": make_billno(1),
                    "target": 1,
                    "source": 33,
                    "msg": "Scan QR Code",
                    "status": "success",
                    "data": {"qr_code_content": f"https://egate.example.sg/pass?passcode={VALID_GATE_PASSCODE}"},
                },
                "ev_pass_events": [
                    {"cmd": "EVENT_SAFETY_ZONE_OCCUPIED", "billno": make_billno(2), "target": 1, "source": 33, "msg": "Safety Zone Occupied", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_SAFETY_ZONE_CLEARED", "billno": make_billno(3), "target": 1, "source": 33, "msg": "Safety Zone Cleared", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_COUNT_SYNC", "billno": make_billno(4), "target": 1, "source": 33, "msg": "Count Sync", "data": {"doorId": 1, "enterTotal": 1, "leaveTotal": 0}},
                ],
            },
            {
                "id": "case_2_already_redeemed",
                "name": "场景2：重复扫码核销失败（ALREADY_REDEEMED -> 拒开1号门 -> 亮红灯 + 报错蜂鸣）",
                "direction": 1,
                "approve_force_entry": False,
                "expect_pass": False,
                "ev_qr_event": {
                    "cmd": "EVENT_QR_CODE",
                    "billno": make_billno(11),
                    "target": 1,
                    "source": 33,
                    "msg": "Scan QR Code",
                    "status": "success",
                    "data": {"qr_code_content": VALID_GATE_PASSCODE},
                },
                "ev_pass_events": [],
            },
            {
                "id": "case_3_too_early_force",
                "name": "场景3：早到票核销覆盖（TOO_EARLY -> 人工核准 force_entry=true 重发 -> REDEEMED 放行）",
                "direction": 1,
                "approve_force_entry": True,
                "expect_pass": True,
                "ev_qr_event": {
                    "cmd": "EVENT_QR_CODE",
                    "billno": make_billno(21),
                    "target": 1,
                    "source": 33,
                    "msg": "Scan QR Code",
                    "status": "success",
                    "data": {"qr_code_content": "https://egate.example.sg/pass?passcode=3001460712961999"},
                },
                "ev_pass_events": [
                    {"cmd": "EVENT_SAFETY_ZONE_OCCUPIED", "billno": make_billno(22), "target": 1, "source": 33, "msg": "Safety Zone Occupied", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_SAFETY_ZONE_CLEARED", "billno": make_billno(23), "target": 1, "source": 33, "msg": "Safety Zone Cleared", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_COUNT_SYNC", "billno": make_billno(24), "target": 1, "source": 33, "msg": "Count Sync", "data": {"doorId": 1, "enterTotal": 2, "leaveTotal": 0}},
                ],
            },
            {
                "id": "case_4_single_exit",
                "name": "场景4：单门反向出闸通行（direct=2 -> 免扫码开1号门 -> 安全区占用/清空 -> 出闸计数 -> 关门复位）",
                "direction": 2,
                "approve_force_entry": False,
                "expect_pass": True,
                "ev_qr_event": None,
                "ev_pass_events": [
                    {"cmd": "EVENT_SAFETY_ZONE_OCCUPIED", "billno": make_billno(31), "target": 1, "source": 33, "msg": "Safety Zone Occupied", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_SAFETY_ZONE_CLEARED", "billno": make_billno(32), "target": 1, "source": 33, "msg": "Safety Zone Cleared", "data": {"door": 1, "zone": 1}},
                    {"cmd": "EVENT_COUNT_SYNC", "billno": make_billno(33), "target": 1, "source": 33, "msg": "Count Sync", "data": {"doorId": 1, "enterTotal": 2, "leaveTotal": 1}},
                ],
            },
        ],
    }


def main():
    payload = build_mock_data()
    with open(TEST_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"[mock.py] 已生成测试数据: {TEST_JSON_PATH} ({len(payload['scenarios'])} 个单门场景)")


if __name__ == "__main__":
    main()
