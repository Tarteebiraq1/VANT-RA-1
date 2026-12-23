"""Masters → web: WebP at a few widths, plus the ink drawing. Falls back to proofs while renders run."""
import cv2, json, os, sys, numpy as np
from finals import *
WEB = '/home/claude/work/site/public/img'; os.makedirs(WEB, exist_ok=True)
MAN = '/home/claude/work/site/src/data/images.json'
def save(im, name, widths, q=80):
    h, w = im.shape[:2]; out = []
    for W in sorted({min(x, w) for x in widths}):
        r = im if W == w else cv2.resize(im, (W, round(W * h / w)), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{WEB}/{name}-{W}.webp', r, [cv2.IMWRITE_WEBP_QUALITY, q]); out.append(W)
    return dict(w=w, h=h, s=out)
def ink(name):
    """Line drawing from the depth and position passes: what a developer is usually handed."""
    img, pos, z, js = load(name); z = np.nan_to_num(z, posinf=2e4); d = np.log(np.clip(z, 1, 2e4)); L = np.abs(cv2.Laplacian(d, cv2.CV_32F, ksize=3))
    n = np.cross(cv2.Sobel(pos, cv2.CV_32F, 1, 0), cv2.Sobel(pos, cv2.CV_32F, 0, 1)); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-6; e = np.abs(cv2.Sobel(n, cv2.CV_32F, 1, 0)).sum(2) + np.abs(cv2.Sobel(n, cv2.CV_32F, 0, 1)).sum(2)
    near = np.clip(1.25 - z / 1500, .16, 1); k = np.clip(np.clip(L * 26, 0, 1) + np.clip((e - .5) * .5, 0, .8) * near, 0, 1) * np.clip(near + .1, 0, 1); k[z > 1.5e4] *= .0
    h, wd = k.shape; k = cv2.resize(k, (1600, 900), interpolation=cv2.INTER_AREA); lo = cv2.GaussianBlur(k, (0, 0), 7); k = np.clip(k / (1 + 1.5 * lo), 0, 1)
    P, I = np.array(PAPER[::-1], np.float32), np.array((0x18, 0x19, 0x17), np.float32); return (P * (1 - k[..., None] * .86) + I * k[..., None] * .86).astype(np.uint8)
def main():
    man = {}
    for n in G:
        src = n if os.path.exists(f'{OUT}/{n}.json') else 'proof_' + n
        if not os.path.exists(f'{OUT}/{src}.json'): print('missing', n); continue
        p = f'{OUT}/{src}.png'
        if not os.path.exists(p) or os.path.getmtime(p) < os.path.getmtime(f'{OUT}/{src}.exr') or '--regrade' in sys.argv: one(src)
        im = cv2.imread(p)
        if src != n: im = cv2.resize(im, None, fx=1 / .3, fy=1 / .3, interpolation=cv2.INTER_CUBIC)
        hero = n.startswith('g_hero'); man[n] = save(im, n, (800, 1080, 1920) if hero else (640, 1080, 1920 if im.shape[1] > 1700 else 1600), 92 if 'time' in n else 84 if hero else 80)
        man[n]['draft'] = src != n
    src = next(s for s in ('c_inkpass', 'c_morning', 'proof_c_morning') if os.path.exists(f'{OUT}/{s}.json')); im = ink(src); man['c_ink'] = save(im, 'c_ink', (640, 1080, 1600), 82)
    json.dump(man, open(MAN, 'w'), indent=0); print(len(man), 'images,', sum(v.get('draft', False) for v in man.values()), 'drafts,', round(sum(os.path.getsize(f'{WEB}/{f}') for f in os.listdir(WEB)) / 1e6, 1), 'MB')
if __name__ == '__main__': main()
