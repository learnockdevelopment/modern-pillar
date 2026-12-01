"""Measure (and optionally apply) how far each BEFORE still drifted from its AFTER.

The before stills are edits of the after stills; the edit can shift or scale the room a
little. SIFT features on the structure (windows, wall edges) give a similarity transform
that warps the before onto the after, so the scroll wipe lines up.

usage: python -I _tools/align.py            # report only
       python -I _tools/align.py --write    # write _raw/key/<room>_before_aligned.png
"""
import sys
from pathlib import Path

import cv2
import numpy as np

KEY = Path(__file__).resolve().parent.parent / "_raw" / "key"
ROOMS = ["living", "kitchen", "bedroom", "bath", "study"]


def gray(p, s):
    im = cv2.imread(str(p), cv2.IMREAD_GRAYSCALE)
    return cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)


def measure(room, s=0.5):
    a = gray(KEY / f"{room}_after.png", s)
    b = gray(KEY / f"{room}_before.png", s)
    sift = cv2.SIFT_create(6000)
    ka, da = sift.detectAndCompute(a, None)
    kb, db = sift.detectAndCompute(b, None)
    m = cv2.BFMatcher().knnMatch(db, da, k=2)
    good = [x for x, y in m if x.distance < 0.72 * y.distance]
    src = np.float32([kb[g.queryIdx].pt for g in good])
    dst = np.float32([ka[g.trainIdx].pt for g in good])
    M, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=3.0,
                                         maxIters=20000, confidence=0.999)
    n = int(inl.sum()) if inl is not None else 0
    M = M.copy()
    M[:, 2] /= s  # translation back to full res
    sc = float(np.hypot(M[0, 0], M[1, 0]))
    rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
    return M, n, len(good), sc, rot


if __name__ == "__main__":
    write = "--write" in sys.argv
    for r in ROOMS:
        M, n, g, sc, rot = measure(r)
        print(f"{r:8s} inliers {n:4d}/{g:4d}  scale {sc:.4f}  rot {rot:+.3f} deg  "
              f"shift {M[0, 2]:+7.1f},{M[1, 2]:+7.1f} px")
        if write:
            b = cv2.imread(str(KEY / f"{r}_before.png"))
            h, w = b.shape[:2]
            out = cv2.warpAffine(b, M, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
            cv2.imwrite(str(KEY / f"{r}_before_aligned.png"), out)
