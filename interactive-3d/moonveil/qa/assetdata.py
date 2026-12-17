import numpy as np,json,base64,gzip,hashlib
from pathlib import Path
p=Path('dist/Moonveil-360-V2.html');a=json.JSONDecoder().raw_decode(p.read_text('utf8').split('const asset=',1)[1])[0];bin=gzip.decompress(base64.b64decode(a['data']));V=np.frombuffer(bin,'<f4',count=a['n']*8).reshape(-1,8).astype(float);F=np.frombuffer(bin,'<u4',offset=a['n']*32).reshape(-1,3);P=a['parts']
def mesh(m):return V[m['v']:m['v']+m['nv']]
def part(n):return [m for m in P if m['name']==n]
def triangles(m):return V[F[m['t']:m['t']+m['nt']],:3]
if __name__=='__main__':
 m=json.loads(Path('proof/metrics.json').read_text());print([(k,v['n'],v['samples'][:1])for k,v in m['self'].items() if v['n']]);print([(k,np.round(v['nearest'][0],1))for k,v in m['contacts'].items() if v['cross']]);print('ground',[(n,min(mesh(q)[:,1].min() for q in part(n)))for n in ['heels','soles','hem']])
