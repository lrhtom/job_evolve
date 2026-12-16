import json


class BaseCommand:
    """eGate 上下位机通用 JSON 指令信封模型。"""

    def __init__(self, cmd, billno, target, source, msg=None, data=None):
        self.cmd = cmd
        self.billno = billno
        self.target = target
        self.source = source
        self.msg = msg
        self.data = {} if data is None else data

    def to_dict(self):
        payload = {
            "cmd": self.cmd,
            "billno": self.billno,
            "target": self.target,
            "source": self.source,
        }
        if self.msg is not None:
            payload["msg"] = self.msg
        payload["data"] = self.data
        return payload

    def to_json(self):
        return json.dumps(self.to_dict(), ensure_ascii=False)

    @classmethod
    def from_dict(cls, raw: dict):
        return cls(
            cmd=raw.get("cmd", ""),
            billno=raw.get("billno", ""),
            target=raw.get("target", 1),
            source=raw.get("source", 33),
            msg=raw.get("msg"),
            data=raw.get("data"),
        )
