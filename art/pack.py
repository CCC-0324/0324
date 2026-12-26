# 二進位容器（不依賴 bpy，主行程也能用）
import json, struct, zlib
class Pack:
    def __init__(s): s.h = {}; s.b = bytearray()
    def put(s, data):
        while len(s.b) % 4: s.b.append(0)
        o = len(s.b); s.b += data; return [o, len(data)]
    def save(s, path):
        h = json.dumps(s.h, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); raw = struct.pack('<I', len(h)) + h + bytes(s.b); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw) + c.flush(); open(path, 'wb').write(z); return len(raw), len(z)
