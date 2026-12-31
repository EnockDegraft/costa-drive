# Makes surfaces-small.js, the half-size copy of surfaces.js that phones and tablets download.
# usage: shrink_surfaces.py surfaces.js surfaces-small.js   (needs opencv-python and numpy)
import sys, json, base64, numpy as np, cv2
SRC, OUT = sys.argv[1:3]
text = open(SRC).read(); data = json.loads(text[text.index('=') + 1:].rstrip().rstrip(';'))
def half(url, q, alpha=False):
    a = cv2.imdecode(np.frombuffer(base64.b64decode(url.split(',')[1]), np.uint8), cv2.IMREAD_UNCHANGED if alpha else cv2.IMREAD_COLOR)
    a = cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA)
    return 'data:image/webp;base64,' + base64.b64encode(cv2.imencode('.webp', a, [cv2.IMWRITE_WEBP_QUALITY, q])[1]).decode()
data['size'] //= 2; data['small'] = True
for l in data['layers']: l['c'] = half(l['c'], 86); l['d'] = half(l['d'], 78)
for k in data.get('cards', {}): data['cards'][k] = half(data['cards'][k], 86, True)
open(OUT, 'w').write('// Half-size photo surfaces for phones and tablets. Generated from surfaces.js by tools/shrink_surfaces.py.\nwindow.CostaSurfaces=' + json.dumps(data, separators=(',', ':')) + ';\n')
