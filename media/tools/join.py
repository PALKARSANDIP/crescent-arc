"""Joins the drone orbit and the arrival into one flight: media/derived/villa/villa-flight.mp4.

The two clips were made apart and end and start on views a few metres from each other. RIFE makes the
missing frames between them, so the camera flies from one into the other without a cut. Where the
arrival moves far between two frames of footage, one frame is made between them as well.

    python join.py <rife49.onnx>      (needs numpy, pillow, onnxruntime and ffmpeg)
"""
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

import rife

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "..", "raw", "videos", "renders", "villa")
OUT = os.path.join(HERE, "..", "derived", "villa")
# the pair of frames whose views agree best without the camera turning back on itself
ORBIT_END, ARRIVE_START = 182, 18
ORBIT_STEP = 3
BRIDGE = 8
# a step that changes the picture more than this gets a frame in the middle (mean grey difference)
WIDE = 10


def frames(name, tmp):
    d = os.path.join(tmp, name)
    os.makedirs(d)
    subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(RAW, name + ".mp4"), os.path.join(d, "%03d.png")], check=True)
    return [os.path.join(d, f) for f in sorted(os.listdir(d))]


def grey(path):
    return np.asarray(Image.open(path).convert("L").resize((160, 90), Image.BILINEAR), dtype=np.float32)


def main():
    s = rife.session(sys.argv[1])
    tmp = tempfile.mkdtemp()
    seq = os.path.join(tmp, "seq")
    os.makedirs(seq)
    n = 0

    def put(src=None, made=None):
        nonlocal n
        path = os.path.join(seq, f"{n:03d}.png")
        shutil.copyfile(src, path) if src else rife.save(made, path)
        n += 1

    try:
        orbit, arrive = frames("F1-orbit", tmp), frames("F2-arrive", tmp)
        for i in range((ORBIT_END - 1) % ORBIT_STEP, ORBIT_END, ORBIT_STEP):
            put(orbit[i])
        a, b = rife.read(orbit[ORBIT_END - 1]), rife.read(arrive[ARRIVE_START - 1])
        for k in range(1, BRIDGE + 1):
            put(made=rife.between(s, a, b, k / (BRIDGE + 1)))
        join = n
        for i in range(ARRIVE_START - 1, len(arrive)):
            put(arrive[i])
            if i + 1 < len(arrive) and np.abs(grey(arrive[i]) - grey(arrive[i + 1])).mean() > WIDE:
                put(made=rife.between(s, rife.read(arrive[i]), rife.read(arrive[i + 1]), 0.5))
        os.makedirs(OUT, exist_ok=True)
        out = os.path.join(OUT, "villa-flight.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "24", "-i", os.path.join(seq, "%03d.png"), "-c:v", "libx264", "-crf", "8", "-pix_fmt", "yuv444p", out], check=True)
        print(f"{n} frames; the arrival starts at frame {join}")
    finally:
        shutil.rmtree(tmp)


main()
