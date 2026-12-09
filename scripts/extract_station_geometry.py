"""Fit Fabrizio B.'s station shell to Station Atlas. Copy mesh positions only."""
import argparse
import json
import math
from pathlib import Path
import struct
from collections import defaultdict

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('glb', type=Path)
args = parser.parse_args()
data = args.glb.read_bytes()
length, = struct.unpack_from('<I', data, 12)
model = json.loads(data[20:20+length])
binary = memoryview(data)[28+length:]

def read_accessor(index):
    a = model['accessors'][index]
    view = model['bufferViews'][a['bufferView']]
    shape = {'SCALAR': 1, 'VEC3': 3}[a['type']]
    fmt = struct.Struct('<' + {5121:'B', 5123:'H', 5125:'I', 5126:'f'}[a['componentType']] * shape)
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = view.get('byteStride', fmt.size)
    return [fmt.unpack_from(binary, start+i*stride) for i in range(a['count'])]

angle = math.radians(22)
sn, cs = math.sin(angle), math.cos(angle)

def fit(v, m):
    x, y, z = [sum(v[i]*m[i*4+k] for i in range(3))+m[12+k] for k in range(3)]
    u, r = cs*x-sn*z, sn*x+cs*z
    # Tie the west edge to the tram reservation and the east wall to track 16.
    xx = .96*u-7
    if u < -70:
        xx += (-70-u)*.3
    if u > 58:
        xx = 48.68+(u-58)*.91
        xx += min((u-58)*.35, 7.5)
    return (xx, max(.06, .62+(y-.5)*.81), r*.81+41)

colors = ('stone', 'lightStone', 'glassRoof', 'darkGlass', 'copper', 'greenMarble', 'marble')
geometry = defaultdict(list)

def finish(material, high, flat):
    if any(w in material for w in ('vetr', 'vetri')) or material == 'tettipartecentraledavanti':
        return 'glassRoof' if flat else 'darkGlass'
    if any(w in material for w in ('tetto', 'tetti', 'slate')):
        return 'copper' if flat else 'stone'
    if 'pilastro' in material:
        return 'greenMarble'
    if any(w in material for w in ('travertino','affresco','atrio','bisque','pavimento')):
        return 'marble' if flat and not high else 'lightStone'
    return 'stone'

def split_polygon(poly, axis, limit, keep_above):
    inside, outside = [], []
    for a, b in zip(poly, poly[1:]+poly[:1]):
        a_in = (a[axis] >= limit) if keep_above else (a[axis] <= limit)
        b_in = (b[axis] >= limit) if keep_above else (b[axis] <= limit)
        (inside if a_in else outside).append(a)
        if a_in != b_in:
            t = (limit-a[axis])/(b[axis]-a[axis])
            cut = tuple(x + t*(y-x) for x,y in zip(a,b))
            inside.append(cut)
            outside.append(cut)
    return inside, outside

def clip_opening(polygons, limits):
    result = []
    for poly in polygons:
        for axis,limit,above in limits:
            if not poly:
                break
            poly, outer = split_polygon(poly,axis,limit,above)
            if len(outer) >= 3:
                result.append(outer)
    return result

def portal_apertures(polygons, near, far):
    for center in (-9.95,-.8,8.35):
        polygons = clip_opening(polygons, [(2,near,True),(2,far,False),
                                          (0,center-2.42,True),(0,center+2.42,False),
                                          (1,3.44,False)])
    return polygons

def triangles(polygons):
    for polygon in polygons:
        for i in range(1,len(polygon)-1):
            yield (polygon[0],polygon[i],polygon[i+1])

for node in model['nodes']:
    matrix = node['matrix']
    for primitive in model['meshes'][node['mesh']]['primitives']:
        material = model['materials'][primitive['material']].get('name','').lower()
        if 'google' in material or material in ('tettopensiline', 'tettitettoie', 'tettopartecentrale'):
            continue
        coords = read_accessor(primitive['attributes']['POSITION'])
        vertices = [fit(v, matrix) for v in coords]
        indices = [i[0] for i in read_accessor(primitive['indices'])] if 'indices' in primitive else range(len(vertices))
        for i in range(0,len(indices),3):
            tri = [vertices[j] for j in indices[i:i+3]]
            ys = [v[1] for v in tri]
            x = sum(v[0] for v in tri)/3
            z = sum(v[2] for v in tri)/3
            top = max(ys)
            flat = top-min(ys)<.8
            if top<.73 or not -96<x<100:
                continue
            lift = flat and top>4.5 and z>36 and -53<x<76
            tone = finish(material, top>4.5, flat)
            target = geometry[('roof/' if lift else '')+tone]
            faces = [tri]
            if not flat and min(ys)<3.44 and min(v[2] for v in tri)<107:
                for near,far in [(60.35,61.55),(88,107)]:
                    if max(v[2] for v in tri)>near and min(v[2] for v in tri)<far:
                        faces = portal_apertures(faces,near,far)
            if not flat and min(ys)<4.03 and min(v[2] for v in tri)<62 and max(v[2] for v in tri)>60.28:
                faces = clip_opening(faces,[(2,60.28,True),(2,62,False),(0,-22.4,True),(0,-17.6,False),(1,4.03,False)])
            # Replace roof surfaces within the new concourse glazing footprint.
            if (flat or min(ys)>6.6) and top>6.6 and min(v[2] for v in tri)<59.15 and max(v[2] for v in tri)>41.7:
                faces = clip_opening(faces, [(2,41.7,True),(2,59.15,False),
                                             (0,-48.45,True),(0,64.45,False),
                                             (1,6.6,True)])
            for face in triangles(faces):
                target.extend(round(part,3) for v in face for part in v)

output = Path(__file__).resolve().parents[1] / 'public/data/station-structure.json'
output.write_text(json.dumps(geometry, separators=(',',':'))+'\n')
print(f'{sum(len(v)//9 for v in geometry.values())} structural faces')
