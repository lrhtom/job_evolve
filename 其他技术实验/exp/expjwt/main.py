import json, struct

# 1) dict <-> JSON 文本 (str)
cfg = {"name": "闸机CH-1", "door": 1, "online": True, "err": None}
txt = json.dumps(cfg, ensure_ascii=False)
back_cfg = json.loads(txt)
print("JSON str:", txt, "->", type(txt).__name__)

# 2) str <-> bytes (UTF-8) 与不可变 bytes vs 可变 bytearray
raw_json = txt.encode("utf-8")
buf = bytearray(raw_json)
buf.extend(b"\n")
print("bytes len:", len(raw_json), "bytearray len:", len(buf))

# 3) HEX 文本 <-> 真字节 <-> 整数
hdr = bytes.fromhex("7E 04 21")
print("hdr:", hdr.hex(" "), "first_int:", hdr[0], "bin:", f"{hdr[0]:08b}")

# 4) 整数 <-> 多字节 (struct 大小端)
be = struct.pack(">BH", 0x21, 0x1234)
le = struct.pack("<BH", 0x21, 0x1234)
print("BE:", be.hex(" "), "LE:", le.hex(" "), "unpack:", struct.unpack(">BH", be))
assert back_cfg == cfg
