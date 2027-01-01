"""Twice the resolution for the pictures of the villa's arrival: media/derived/villa/<name>-x2.png.
The tour walks the camera toward the front door, much closer than the pictures were made for, so
they are enlarged by Swin2SR (lightweight x2), tile by tile; each tile is run with a margin of its
neighbours so no seam shows. The drone view is the render V01-front (2400 px wide); the two steps up
to the door are frames of the arrival clip F2-arrive (1280 px wide), taken out with ffmpeg: frame 42
stands before the house, frame 62 at the open door, looking into the foyer. On Windows, onnxruntime-directml runs it on the
GPU (about 7 minutes); plain onnxruntime on the CPU takes much longer.

    python upscale.py <swin2SR-lightweight-x2-64.onnx> [name ...]   (needs numpy, pillow, onnxruntime, ffmpeg)
    model: onnx/model.onnx from huggingface.co/Xenova/swin2SR-lightweight-x2-64
"""
import os
import subprocess
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "..", "raw", "images", "renders", "villa")
CLIPS = os.path.join(HERE, "..", "raw", "videos", "renders", "villa")
OUT = os.path.join(HERE, "..", "derived", "villa")
# a render, or a frame of a clip (counted from 0)
PICTURES = {"V01-front": None, "V02-approach": ("F2-arrive.mp4", 42), "V03-threshold": ("F2-arrive.mp4", 62)}


def picture(name, frame):
    if frame is None:
        return Image.open(os.path.join(RAW, name + ".png"))
    clip, n = frame
    still = os.path.join(OUT, name + ".png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(CLIPS, clip), "-vf", f"select=eq(n\\,{n})", "-frames:v", "1", still], check=True)
    return Image.open(still)


TILE, PAD = 256, 16  # each tile is run with PAD pixels of its neighbours around it

s = ort.InferenceSession(sys.argv[1], providers=[p for p in ("DmlExecutionProvider", "CPUExecutionProvider") if p in ort.get_available_providers()])
os.makedirs(OUT, exist_ok=True)
only = sys.argv[2:]  # names to make; all of them if none
for name, frame in PICTURES.items():
    if only and name not in only:
        continue
    a = np.asarray(picture(name, frame).convert("RGB"), dtype=np.float32) / 255
    h, w, _ = a.shape
    big = np.zeros((h * 2, w * 2, 3), np.float32)
    for y in range(0, h, TILE):
        for x in range(0, w, TILE):
            y0, x0 = max(0, y - PAD), max(0, x - PAD)
            y1, x1 = min(h, y + TILE + PAD), min(w, x + TILE + PAD)
            tile = a[y0:y1, x0:x1]
            # the model works in windows of 8: pad the tile by mirroring, then cut the padding off again
            th, tw = tile.shape[:2]
            ph, pw = (-th) % 8, (-tw) % 8
            tile = np.pad(tile, ((0, ph), (0, pw), (0, 0)), mode="reflect")
            out = s.run(None, {"pixel_values": tile.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
            out = out[: th * 2, : tw * 2]
            # keep only the tile's own part: the overlap was there so its edges are seen in context
            iy, ix = (y - y0) * 2, (x - x0) * 2
            ty, tx = min(TILE, h - y) * 2, min(TILE, w - x) * 2
            big[y * 2 : y * 2 + ty, x * 2 : x * 2 + tx] = out[iy : iy + ty, ix : ix + tx]
        print(name, f"{min(100, (y + TILE) * 100 // h)}%", flush=True)
    Image.fromarray((np.clip(big, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name + "-x2.png"))
    print(name, "done")
