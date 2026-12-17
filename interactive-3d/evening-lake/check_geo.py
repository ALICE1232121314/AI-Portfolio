from pathlib import Path
import json, gzip, struct

p = Path(__file__).resolve().parent
assert (p / "flat.gz").is_file(), "需要可离线解码的立体网格，不是视频"
raw = gzip.decompress((p / "flat.gz").read_bytes())
n = int.from_bytes(raw[:4], "little")
meta = json.loads(raw[4 : 4 + n])
off = n + 4
assert len(meta["palette"]) >= 33
for label, (nv, ni) in meta["groups"].items():
    assert nv > 0 and ni > 0 and ni % 3 == 0
    off += nv * 12
    inds = memoryview(raw)[off : off + ni * 4].cast("I")
    assert max(inds) < nv
    off += ni * 4
assert len(raw) == off
assert {"shell", "cel", "curtain", "lamp", "chime", "petals", "minute", "hour"} <= set(meta["groups"])
print("valid geometry", meta["groups"], len(raw))
