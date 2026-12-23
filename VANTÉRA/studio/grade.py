"""Post: height fog, bloom, AgX view transform, grain, web sizes. Works on the linear EXR so looks can change without re-rendering."""
import json, os, sys, glob
import numpy as np, cv2, OpenEXR
import PyOpenColorIO as ocio

OUT = '/home/claude/work/out'

_cfg = ocio.Config.CreateFromFile('/usr/local/lib/python3.13/dist-packages/bpy/5.3/datafiles/colormanagement/config.ocio')
_proc = {}


def view(img, look='AgX - Medium High Contrast', vt='AgX'):
    k = (look, vt)
    if k not in _proc:
        t = ocio.DisplayViewTransform(src='Linear Rec.709', display='sRGB', view=vt)
        g = ocio.GroupTransform()
        if look: g.appendTransform(ocio.LookTransform('Linear Rec.709', 'Linear Rec.709', look, skipColorSpaceConversion=False))
        g.appendTransform(t)
        _proc[k] = _cfg.getProcessor(g).getDefaultCPUProcessor()
    a = np.ascontiguousarray(img.astype(np.float32)); _proc[k].applyRGB(a); return a


def load(name):
    f = OpenEXR.File(f'{OUT}/{name}.exr')
    ch = {}
    for p in f.parts:
        for k, c in p.channels.items(): ch[k] = c.pixels.astype(np.float32)
    def pick(*keys):
        for k in ch:
            if any(q in k for q in keys): return ch[k]
    rgb = pick('Combined'); pos = np.stack([ch[next(k for k in ch if k.endswith('Position.' + a))] for a in 'XYZ'], -1); z = pick('Depth')
    if z is not None and z.ndim == 3: z = z[..., 0]
    return rgb[..., :3].copy(), pos, z, json.load(open(f'{OUT}/{name}.json'))


def rgbh(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return (np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)).astype(np.float32)


def fog(img, pos, z, cam, color, density, falloff=60., base=0., sky=0., start=0., maxf=1.):
    """Exponential height fog integrated along the view ray."""
    bg = (z > 1e6)
    cz = cam[2] - base; pz = np.where(bg, cz, pos[..., 2] - base); d = np.where(bg, 0, np.maximum(z - start, 0))
    a, b = np.exp(-np.clip(cz, -50, 1e5) / falloff), np.exp(-np.clip(pz, -50, 1e5) / falloff)
    dz = pz - cz; mean = np.where(np.abs(dz) < .5, a, (a - b) * falloff / np.where(np.abs(dz) < .5, 1, dz))
    f = 1 - np.exp(-density * d * mean); f = np.where(bg, sky, f)[..., None] * maxf
    return img * (1 - f) + np.asarray(color, np.float32) * f


def bloom(img, k=.08, thr=1., sizes=(3, 9, 27)):
    h, w = img.shape[:2]; s = cv2.resize(img, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    b = np.minimum(np.maximum(s - thr, 0), 30.); acc = np.zeros_like(s)
    for q in sizes: acc += cv2.GaussianBlur(b, (0, 0), q * w / 1600)
    return img + cv2.resize(acc, (w, h), interpolation=cv2.INTER_LINEAR) * k


def rain(h, w, seed=3, n=2600, ln=(26, 90), slant=.07, a=.5):
    r = np.random.default_rng(seed); L = np.zeros((h, w), np.float32)
    for _ in range(int(n * w * h / 1.44e6)):
        x, y = r.uniform(-20, w), r.uniform(-60, h); d = r.uniform(*ln) * h / 900; v = float(r.uniform(.1, 1) ** 2 * a)
        cv2.line(L, (int(x), int(y)), (int(x - d * slant), int(y + d)), v, 1, cv2.LINE_AA)
    return cv2.GaussianBlur(L, (0, 0), .7)


def horizon(img, z, near=3500., far=22000.):
    """Melt the last kilometres of ground into the sky and paint over the dark rim under the horizon."""
    last = img[0].copy(); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32); t = np.clip((z - near) / (far - near), 0, 1); t = t * t * (3 - 2 * t)
    for y in range(img.shape[0]):
        bg = z[y] > 1e6; bad = bg & (lum(img[y]) < .62 * lum(last)); good = bg & ~bad
        last = np.where(good[:, None], img[y] * .5 + last * .5, last); img[y] = np.where(bad[:, None], last, img[y])
        k = np.where(bg, 0, t[y])[:, None]; img[y] = img[y] * (1 - k) + last * k
    return img


def finish(name, out=None, vt='AgX', exposure=0., look='AgX - Medium High Contrast', fogs=(), bl=(.08, 1.), sat=1., tint=(1, 1, 1), grain=.012, vig=.12, rn=None, lift=None, hook=None, gamma=1., hz=True):
    img, pos, z, js = load(name)
    z = np.nan_to_num(z, posinf=1e10)
    for f in fogs: img = fog(img, pos, z, js['cam'], **f)
    if fogs and hz: img = horizon(img, z)
    if hook: img = hook(img, pos, z)
    if bl: img = bloom(img, *bl)
    img = img * (2 ** exposure) * np.asarray(tint, np.float32)
    if rn is not None:
        L = rain(*img.shape[:2], **rn.get('o', {}))[..., None]; m = cv2.GaussianBlur(img, (0, 0), 6)
        img = img * (1 - L * .25) + L * (m * .9 + rn.get('k', .04))
    v = np.clip(img if vt == 'Raw' else view(np.maximum(img, 0), look, vt), 0, 1)
    if gamma != 1: v = v ** gamma
    if sat != 1:
        y = (v @ np.array([.2126, .7152, .0722], np.float32))[..., None]; v = y + (v - y) * sat
    h, w = v.shape[:2]
    if vig:
        yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / w, (yy - h / 2) / h) / .707; v = v * (1 - vig * r[..., None] ** 2.4)
    if grain:
        g = np.random.default_rng(1).normal(0, grain, (h, w, 1)).astype(np.float32); v = v + g * (1 - np.abs(v.mean(-1, keepdims=True) * 2 - 1) * .5)
    u8 = (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)
    p = f'{OUT}/{out or name}.png'; cv2.imwrite(p, u8[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1])
    return p
