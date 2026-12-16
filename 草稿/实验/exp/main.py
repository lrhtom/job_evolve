import json
import asyncio
from model.BaseCommand import BaseCommand
from model.Passenger import Passenger, PassengerPosition
from model.Turnstile import BuzzerVoice, LedColor, Turnstile

command = BaseCommand(
    cmd="some_command",
    billno="some_billno",
    target="some_target",
    source="some_source",
    msg="some_message",
    data={"key": "value"}
)


turnstile = Turnstile()#闸机
tour = Passenger("SG20261202", PassengerPosition.BEFORE_GATE)  # 假设游客对象
#-----------------工具函数-----------------

def move_tour(position: PassengerPosition) -> None:
    tour.position = position
    turnstile.doors[1].light_curtain.occupied = tour.is_in_safety_area()
    turnstile.set_led()


#-----------------流程逻辑函数-----------------

def door_init() -> bool:
    if not door_close():
        return False
    print("Door initialized to closed state.")
    return True

def tour_start() -> None:
    move_tour(PassengerPosition.BEFORE_GATE)

def tour_scan_code(code: str) -> bool:
    data = turnstile.qr_reader.scan(code)
    return send_cmd_to_ipc("EVENT_QR_CODE", data, msg="Scan QR Code", wait_reply=True)

def send_cmd_to_ipc(cmd, data, msg=None, wait_reply=False):
    # 模拟发送命令到 IPC
    print(f"Sending command: {cmd}, data: {data}, msg: {msg}, wait_reply: {wait_reply}")
    # 这里可以添加实际的发送逻辑
    #[{"cmd": cmd, "billno": "some_billno", "target": "some_target", "source": "some_source", "msg": msg, "data": data}]
    return verify_id_with_PrioTicket_V3_2(data["qr_code_content"])

def verify_id_with_PrioTicket_V3_2(passcode: str) -> bool:
    return passcode == "SG20261202"  # 本地模拟验票

def door_open(permission: bool) -> bool:
    if not permission:
        print("Permission denied. Cannot open the door.")
        return False
    if not turnstile.open_door(1):
        return False

    turnstile.set_led()
    print("Door opened.")
    return True


def door_close() -> bool:
    door_was_open = turnstile.doors[1].is_open
    if tour.is_in_safety_area() or not turnstile.close_door(1):
        print("Safety zone occupied. Closing blocked.")
        return False

    turnstile.set_led()
    if door_was_open:
        print("Door closed.")
    return True


def tour_enter_safety_area() -> None:
    move_tour(PassengerPosition.FRONT_SAFETY_ZONE)


def tour_enter_door_middle() -> None:
    move_tour(PassengerPosition.AT_GATE)


def tour_leave_door_middle() -> None:
    move_tour(PassengerPosition.REAR_SAFETY_ZONE)


def tour_leave_safety_area() -> None:
    move_tour(PassengerPosition.AFTER_GATE)

#-----------------流程逻辑开始-----------------
def solve(token: str) -> bool:
    # 初始化 1 号门，安全区有人时结束本次流程。
    if not door_init():
        return False

    # 游客到达闸机前，准备扫码。
    tour_start()
    # 保存本次扫描的二维码原文。
    tour.qr_code_content = token
    # 读头上报扫码结果，模拟 IPC 返回放行结果。
    permission = tour_scan_code(tour.qr_code_content)
    # 获准并成功开门后，游客才开始通行。
    if not door_open(permission):
        # 验票被拒绝时，两组灯亮红并播放失败提示音。
        if not permission:
            turnstile.set_led_and_play_voice(LedColor.RED, BuzzerVoice.FAILURE)
        return False

    # 开门成功后，两组灯亮绿并播放一次成功提示音。
    turnstile.set_led_and_play_voice(LedColor.GREEN, BuzzerVoice.SUCCESS)

    # 游客进入门前侧安全区，光幕检测到占用。
    tour_enter_safety_area()
    # 游客经过门中间，仍在安全区内。
    tour_enter_door_middle()
    # 游客到达门后侧，仍在安全区内。
    tour_leave_door_middle()
    # 游客走出门后侧安全区，光幕恢复清空。
    tour_leave_safety_area()
    # 关闭 1 号门，返回关门结果。
    return door_close()


if __name__ == "__main__":
    solve(tour.qr_code_content)
    solve("无效票")
#-----------------流程逻辑结束-----------------


