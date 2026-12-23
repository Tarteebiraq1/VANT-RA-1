"""Flat colour tiles of the interior materials for the browser."""
import kit, interior as I
from kit import *
import cv2, numpy as np
from grade import load, view
reset(); LIGHTS.update(accent=0, wet=0); I.ST.update(I.STYLES['signature'])
OUTT = ROOT + '/site/public/models/tex'; os.makedirs(OUTT, exist_ok=True)
w = bpy.context.scene.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); b = nt.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (1, 1, 1, 1); o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], o.inputs[0])
for name, mt, size, wall in (('oak', 'oak', 3.96, 0), ('walnut', 'walnut', 2.4, 1), ('marble', 'marble_white', 3.2, 1), ('travertine', 'travertine_i', 3.3, 1), ('paving', 'paving', 4.8, 0)):
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
    m = Mesh('p'); h = size / 2
    if wall: m.face(mt, [(0, 0, 0), (size, 0, 0), (size, 0, size), (0, 0, size)]); m.build(); c = cam((h, -5, h), (h, 0, h), 50)
    else: m.face(mt, [(0, 0, 0), (size, 0, 0), (size, size, 0), (0, size, 0)]); m.build(); c = cam((h, h, 5), (h, h + .0001, 0), 50)
    c.data.type = 'ORTHO'; c.data.ortho_scale = size; render('tex_' + name, 1024, 1024, 24)
    img = load('tex_' + name)[0]; img = np.clip(img, 0, 1); s = np.where(img <= .0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - .055)
    cv2.imwrite(f'{OUTT}/{name}.webp', (s * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82])
