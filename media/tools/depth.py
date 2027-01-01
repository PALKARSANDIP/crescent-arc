"""Depth maps for the villa's rooms: media/derived/villa/<name>-depth.png, high where things are near.
Red is the order of depth (the share of the picture that lies farther away): it decides which part of
a room turns into the next one first, and spreads that evenly over the hand-over. Green is the depth
itself,
made very soft: the camera moves by it, so a wall or a window frame never bends. Blue is the depth
softened a little: the camera slides sideways by it, so near things pass in front of far ones.

    python depth.py <depth-anything-v2-small.onnx> [name ...]      (needs numpy, pillow and onnxruntime)
"""
import os
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "..", "raw", "images", "renders", "villa")
OUT = os.path.join(HERE, "..", "derived", "villa")
ROOMS = ["V01-front", "V02-approach", "V03-threshold", "V10-living", "V11-foyer", "V12-dining", "V13-mandir", "V14-bedroom", "V15-bath", "V16-kids", "V20-pool"]
W, H = 924, 518  # multiples of 14, 16:9

opts = ort.SessionOptions()
opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL  # the half-precision model fails with it on
s = ort.InferenceSession(sys.argv[1], opts, providers=["CPUExecutionProvider"])
inp = s.get_inputs()[0]
kind = np.float16 if "float16" in inp.type else np.float32
os.makedirs(OUT, exist_ok=True)
only = sys.argv[2:]  # names to make; all of them if none
for name in ROOMS:
    if only and name not in only:
        continue
    # a frame of a clip has no render: its enlarged copy (upscale.py) is read instead
    src = os.path.join(RAW, name + ".png")
    if not os.path.exists(src):
        src = os.path.join(OUT, name + "-x2.png")
    a = np.asarray(Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS), dtype=np.float32) / 255
    a = (a - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    d = s.run(None, {inp.name: a.transpose(2, 0, 1)[None].astype(kind)})[0].squeeze().astype(np.float32)
    lo, hi = np.percentile(d, [1, 99])
    d = np.clip((d - lo) / (hi - lo), 0, 1)
    img = Image.fromarray((d * 255).astype(np.uint8))
    rank = np.searchsorted(np.sort(d, axis=None), d) / d.size
    order = Image.fromarray((rank * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    # mirrored past its edges first, so the blur keeps its full strength out to the corners
    pad = 200
    wide = Image.fromarray(np.pad(np.asarray(img), pad, mode="reflect"))
    soft = wide.filter(ImageFilter.GaussianBlur(55)).crop((pad, pad, pad + W, pad + H))
    side = wide.filter(ImageFilter.GaussianBlur(24)).crop((pad, pad, pad + W, pad + H))
    Image.merge("RGB", (order, soft, side)).resize((1024, 576), Image.BICUBIC).save(os.path.join(OUT, name + "-depth.png"))
    print(name, "done")
