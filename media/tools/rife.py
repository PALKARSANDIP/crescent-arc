"""Makes a picture between two film frames with RIFE 4.9 (ONNX). Used by join.py."""
import os
import numpy as np
import onnxruntime as ort
from PIL import Image

W, H, PH = 1280, 720, 768  # the network wants multiples of 64


def session(model):
    opts = ort.SessionOptions()
    opts.log_severity_level = 3
    return ort.InferenceSession(model, opts, providers=["DmlExecutionProvider", "CPUExecutionProvider"])


def read(path):
    a = np.asarray(Image.open(path).convert("RGB").resize((W, H)), dtype=np.float32) / 255
    a = np.pad(a, ((0, PH - H), (0, 0), (0, 0)), mode="reflect")
    return a.transpose(2, 0, 1)[None]


def between(s, a, b, t):
    names = [i.name for i in s.get_inputs()]
    out = s.run(None, {names[0]: a, names[1]: b, names[2]: np.array([t], dtype=np.float32)})[0]
    return np.clip(out, 0, 1).astype(np.float32)


def save(x, path):
    Image.fromarray((x[0].transpose(1, 2, 0)[:H] * 255 + 0.5).astype(np.uint8)).save(path, compress_level=1)
