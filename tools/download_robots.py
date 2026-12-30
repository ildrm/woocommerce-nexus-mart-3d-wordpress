import json,pathlib,subprocess,concurrent.futures,re,time,sys
p=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).parent/'model-source'
p.mkdir(parents=True,exist_ok=True)
if not (p/'tree.json').exists():
 subprocess.run(['curl','-fLsS','https://api.github.com/repos/google-deepmind/mujoco_menagerie/git/trees/0b8773ab17a2472e819ac366cd9f73d4df352435?recursive=1','-o',str(p/'tree.json')],check=True)
t=json.load(open(p/'tree.json')); sha=t['sha']; entries={x['path']:x for x in t['tree'] if x['type']=='blob'}
models={'unitree_h1':'h1.xml','unitree_g1':'g1.xml','unitree_go1':'go1.xml','unitree_go2':'go2.xml','unitree_a1':'a1.xml','anybotics_anymal_c':'anymal_c.xml','boston_dynamics_spot':'spot.xml','pal_talos':'talos.xml','robotis_op3':'op3.xml','booster_t1':'t1.xml','google_barkour_v0':'barkour_v0.xml','apptronik_apollo':'apptronik_apollo.xml'}
def get(path):
 dst=p/path;dst.parent.mkdir(parents=True,exist_ok=True)
 if dst.exists() and dst.stat().st_size==entries[path]['size']:return True
 cp=subprocess.run(['curl','-fLsS','--retry','2','--connect-timeout','12','--max-time','90',f'https://raw.githubusercontent.com/google-deepmind/mujoco_menagerie/{sha}/{path}','-o',str(dst)],capture_output=True)
 if cp.returncode: print('FAILED',path,cp.stderr.decode()[:100],flush=True);return False
 return True
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as e:
 list(e.map(get,[d+'/'+f for d,x in models.items() for f in [x,'LICENSE','README.md'] if d+'/'+f in entries]))
def acquire(d):
 x=models[d]; s=(p/d/x).read_text(); fs=set(re.findall(r'file\s*=\s*"([^"]+)"',s)); paths=[]
 for f in fs:
  candidates=[q for q in entries if q.startswith(d+'/') and (q.endswith('/'+f) or q==d+'/'+f)]
  # XML assets may have duplicate basenames; preserve actual directory
  if candidates:paths+=candidates
  else: print('unknown',d,f,flush=True)
 # licenses and readmes already obtained; include assets only.
 print(d,len(set(paths)),round(sum(entries[q]['size'] for q in set(paths))/1e6,1),flush=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as e:list(e.map(get,set(paths)))
 print('READY',d,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as e:list(e.map(acquire,models))
