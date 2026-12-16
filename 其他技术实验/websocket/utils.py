import json


def encode(data: dict) -> str:
  """传入字典，编码为 JSON 字符串。"""
  return json.dumps(data, ensure_ascii=False)


def decode(raw: str | bytes) -> dict | None:
  """传入 JSON 字符串或字节，反解为字典；格式非法或非字典时返回 None。"""
  try:
    data = json.loads(raw)
  except (json.JSONDecodeError, UnicodeDecodeError, TypeError):
    return None
  return data if isinstance(data, dict) else None
