from pathlib import Path
import mujoco as mj, numpy as np, json, base64, shutil, re, fast_simplification as fs, concurrent.futures, sys
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree
P=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).parent/'model-source'
OUT=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/'dist'/'robots';OUT.mkdir(parents=True,exist_ok=True)
SHA=json.load(open(P/'tree.json'))['sha']
MODELS=[
('unitree_h1','h1.xml','Unitree H1','humanoid','humanoid-10','BSD-3-Clause'),
('unitree_g1','g1.xml','Unitree G1','humanoid','humanoid-11','BSD-3-Clause'),
('apptronik_apollo','apptronik_apollo.xml','Apptronik Apollo','humanoid','humanoid-06','Apache-2.0'),
('pal_talos','talos.xml','PAL Robotics TALOS','humanoid','humanoid-23','Apache-2.0'),
('robotis_op3','op3.xml','ROBOTIS OP3','humanoid','humanoid-33','Apache-2.0'),
('booster_t1','t1.xml','Booster T1','humanoid','humanoid-t1','Apache-2.0'),
('unitree_go1','go1.xml','Unitree Go1','animal','animal-07','BSD-3-Clause'),
('unitree_go2','go2.xml','Unitree Go2','animal','animal-08','BSD-3-Clause'),
('unitree_a1','a1.xml','Unitree A1','animal','animal-11','BSD-3-Clause'),
('anybotics_anymal_c','anymal_c.xml','ANYbotics ANYmal C','animal','animal-12','BSD-3-Clause'),
('boston_dynamics_spot','spot.xml','Boston Dynamics Spot','animal','animal-01','BSD-3-Clause'),
('google_barkour_v0','barkour_v0.xml','Google Barkour v0','animal','animal-barkour','Apache-2.0')]
def pack(a,dtype):return base64.b64encode(np.asarray(a,dtype=dtype).tobytes()).decode()
def val(a):return np.asarray(a).round(6).tolist()
def do(rec):
 dname,xml,name,category,id,license=rec
 m=mj.MjModel.from_xml_path(str(P/dname/xml));d=mj.MjData(m)
 if m.nkey:mj.mj_resetDataKeyframe(m,d,0)
 d.qpos[3:7]=[1,0,0,0];mj.mj_forward(m,d)
 jn={mj.mj_id2name(m,mj.mjtObj.mjOBJ_JOINT,j):j for j in range(m.njnt)}
 bn={mj.mj_id2name(m,mj.mjtObj.mjOBJ_BODY,j):j for j in range(m.nbody)}
 def jid(n):return jn[n]
 def adr(j):return m.jnt_qposadr[j]
 def bound(j):
  if m.jnt_limited[j]:return m.jnt_range[j].copy()
  return np.array([-1.2,1.2])
 # Create relaxed stance using real joints; restrict humanoid knees to anatomically correct side.
 legs=[]; arms=[]
 if category=='humanoid':
  for s,ss in [('left','l'),('right','r')]:
   if dname=='unitree_h1':ns=[s+'_hip_pitch',s+'_knee',s+'_ankle'];foot=s+'_ankle_link';arm=s+'_shoulder_pitch'
   elif dname=='unitree_g1':ns=[s+'_hip_pitch_joint',s+'_knee_joint',s+'_ankle_pitch_joint'];foot=s+'_ankle_roll_link';arm=s+'_shoulder_pitch_joint'
   elif dname=='booster_t1':ns=[s.title()+'_Hip_Pitch',s.title()+'_Knee_Pitch',s.title()+'_Ankle_Pitch'];foot=s+'_foot_link';arm=s.title()+'_Shoulder_Pitch'
   elif dname=='apptronik_apollo':ns=[ss+'_hip_fe',ss+'_knee_fe',ss+'_ankle_pd'];foot=ss+'_foot_link';arm=ss+'_shoulder_fe'
   elif dname=='pal_talos':ns=[f'leg_{s}_{i}_joint' for i in [3,4,5]];foot=f'leg_{s}_6_link';arm=f'arm_{s}_1_joint'
   else:ns=[ss+'_hip_pitch',ss+'_knee',ss+'_ank_pitch'];foot=ss+'_ank_roll_link';arm=ss+'_sho_pitch'
   jj=list(map(jid,ns));sgn=np.sign(d.xaxis[jj,1]);sgn[sgn==0]=1
   # Start in slight crouch so the leg never approaches a singular, straight knee.
   if abs(d.qpos[adr(jj[1])])<.15:
    for j,angle,direction in zip(jj,[-.18,.36,-.18],sgn):d.qpos[adr(j)]=np.clip(angle*direction,*bound(j))
   legs.append((s,jj,bn[foot],sgn[1]));arms.append(jid(arm))
  if dname=='robotis_op3':
   # OEM description is in a T-pose; fold shoulders down to a relaxed posture.
   for s,angle in [('l',1.32),('r',-1.32)]:d.qpos[adr(jid(s+'_sho_roll'))]=angle
 else:
  if dname.startswith('unitree_'):
   for s in ['FL','FR','RL','RR']:legs.append((s,[jid(s+'_'+k+'_joint') for k in ['hip','thigh','calf']],bn[s+'_calf'],0))
  elif dname=='boston_dynamics_spot':
   for s in ['fl','fr','hl','hr']:legs.append((s,[jid(s+'_'+k) for k in ['hx','hy','kn']],bn[s+'_lleg'],0))
  elif dname=='anybotics_anymal_c':
   for s in ['LF','RF','LH','RH']:legs.append((s,[jid(s+'_'+k) for k in ['HAA','HFE','KFE']],bn[s+'_SHANK'],0))
  else:
   for s in ['front_left','front_right','hind_left','hind_right']:legs.append((s,[jid(k+'_'+s) for k in ['abduction','hip','knee']],bn['lower_leg_1to1_'+s],0))
 mj.mj_forward(m,d)
 group=1 if dname=='apptronik_apollo' else 0 if dname=='google_barkour_v0' else 2
 vg=[i for i in range(m.ngeom) if m.geom_group[i]==group and m.geom_type[i]==mj.mjtGeom.mjGEOM_MESH and m.geom_bodyid[i]>0]
 # Visual geometry from the original simulation files. Never export collision proxies.
 meshes={};geoms=[];bounds=[];bybody={}
 def vertices(k):
  a=m.mesh_vertadr[k];return np.array(m.mesh_vert[a:a+m.mesh_vertnum[k]],dtype=np.float32)
 def arrays(k,mat):
  key=(int(k),int(mat))
  if key in meshes:return meshes[key][0]
  a=m.mesh_faceadr[k];count=m.mesh_facenum[k];v=vertices(k);f=np.array(m.mesh_face[a:a+count],dtype=np.int32)
  # Use source material colors and, when applicable, sample the original painted texture.
  colored=None;tx=-1
  if mat>=0 and m.ntex:
   texids=np.asarray(m.mat_texid[mat]).reshape(-1); good=texids[texids>=0]
   if len(good):tx=int(good[0])
  if tx>=0 and m.mesh_texcoordadr[k]>=0:
   try:
    off=m.mesh_texcoordadr[k];nt=m.mesh_texcoordnum[k];uv=m.mesh_texcoord[off:off+nt];ft=m.mesh_facetexcoord[a:a+count]
    tw,th,channels=int(m.tex_width[tx]),int(m.tex_height[tx]),int(m.tex_nchannel[tx]);to=m.tex_adr[tx]
    img=np.asarray(m.tex_data[to:to+tw*th*channels]).reshape(th,tw,channels)
    uv=uv[np.clip(ft,0,len(uv)-1)];xs=(uv[:,:,0]%1*(tw-1)).astype(int);ys=((1-uv[:,:,1]%1)*(th-1)).astype(int)
    cols=img[ys,xs,:3]/255;acc=np.zeros((len(v),3));cnt=np.zeros(len(v));np.add.at(acc,f.ravel(),cols.reshape(-1,3));np.add.at(cnt,f.ravel(),1);colored=acc/np.maximum(cnt[:,None],1)
   except Exception:colored=None
  # Weld coincident visual vertices first. The OEM STL/OBJ assets often contain
  # duplicated triangles and split UV seams; simplifying those as disconnected
  # triangles causes holes in very thin cosmetic panels.
  keys=np.rint(v/0.000005).astype(np.int64)
  _,first,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True)
  v=v[first];f=inv[f];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
  _,keep=np.unique(np.sort(f,axis=1),axis=0,return_index=True);f=f[np.sort(keep)].astype(np.int32)
  if colored is not None:colored=colored[first]
  # Preserve visual shell geometry at a much higher triangle budget.
  extent=float(np.max(np.ptp(v,axis=0)))
  target=min(len(f),6000 if extent>.18 else 3000 if extent>.07 else 1400)
  if len(f)>target:
   vv,ff=fs.simplify(v.astype(np.float64),f,target_count=target);vv=np.asarray(vv);ff=np.asarray(ff)
  else:vv,ff=v,f
  if colored is not None:colored=colored[cKDTree(v).query(vv)[1]]
  # CPU fallback displays a real lower-resolution version of the same mesh.
  low_target=1200 if extent>.22 else 700 if extent>.09 else 360
  if len(ff)>low_target:
   lv,lf=fs.simplify(vv.astype(np.float64),ff.astype(np.int32),target_count=low_target)
  else:lv,lf=vv,ff
  data={'position':pack(vv,'<f4'),'index':pack(ff,'<u4'),'lowPosition':pack(lv,'<f4'),'lowIndex':pack(lf,'<u4'),'index32':True,'triangles':len(ff)}
  if colored is not None:data['color']=pack(np.clip(colored*255,0,255),'u1')
  idx=len(meshes);meshes[key]=(idx,data);return idx
 for i in vg:
  k=int(m.geom_dataid[i]);b=int(m.geom_bodyid[i]);mat=int(m.geom_matid[i]);v=vertices(k);r=d.geom_xmat[i].reshape(3,3);p=d.geom_xpos[i]
  world=v@r.T+p;bounds.append(np.vstack([world.min(0),world.max(0)]));bybody.setdefault(b,[]).append(world)
  br=d.xmat[b].reshape(3,3);bp=d.xpos[b]
  rgba=m.mat_rgba[mat] if mat>=0 else m.geom_rgba[i]
  geoms.append({'body':b-1,'mesh':arrays(k,mat),'position':val(br.T@(p-bp)),'quaternion':val(Rotation.from_matrix(br.T@r).as_quat()),'color':val(rgba[:3]),'metal':float(np.clip(m.mat_reflectance[mat],0,.5)) if mat>=0 else .08})
 # Recover sole location from the actual foot triangles, not an invented leg length.
 def descendant(a,b):
  while a and a!=b:a=m.body_parentid[a]
  return a==b
 refs=[]
 for side,jj,b,sign in legs:
  points=[p for child,parts in bybody.items() if descendant(child,b) for p in parts]
  if not points:raise ValueError('missing foot '+str(side))
  pts=np.concatenate(points);low=pts[:,2].min();sole=pts[pts[:,2]<low+.008].mean(0);sole[2]=low
  local=d.xmat[b].reshape(3,3).T@(sole-d.xpos[b]);refs.append((side,jj,b,sign,local,sole.copy(),d.xmat[b].reshape(3,3).copy()))
 bbox=np.array(bounds);lo=bbox[:,0].min(0);hi=bbox[:,1].max(0);height=float(hi[2]-lo[2]);base=d.qpos.copy();base[2]-=lo[2];mj.mj_forward(m,d)
 for i,r in enumerate(refs):
  s,j,b,sg,l,_,rot=r;refs[i]=(s,j,b,sg,l,d.xpos[b]+d.xmat[b].reshape(3,3)@l,rot)
 parents=[int(m.body_parentid[b])-1 for b in range(1,m.nbody)]
 def transforms():
  out=[]
  for b in range(1,m.nbody):
   par=int(m.body_parentid[b]);pr=d.xmat[par].reshape(3,3);p=pr.T@(d.xpos[b]-d.xpos[par]);r=pr.T@d.xmat[b].reshape(3,3)
   if par==0:p[0]-=(lo[0]+hi[0])/2;p[1]-=(lo[1]+hi[1])/2
   out.extend(np.r_[p,Rotation.from_matrix(r).as_quat()])
  return val(out)
 d.qpos[:]=base;mj.mj_forward(m,d);idle=transforms()
 clips={}; stats={}; N=32
 for mode in ['walk','run']:
  frames=[];errors=[];duty=.62 if category=='humanoid' else .75
  if mode=='run':duty=.57 if category=='humanoid' else .52
  stride=height*(.32 if mode=='walk' else .48) if category=='humanoid' else height*(.47 if mode=='walk' else .65)
  lift=height*(.07 if mode=='walk' else .12) if category=='humanoid' else height*(.12 if mode=='walk' else .19)
  for f in range(N):
   t=f/N;d.qpos[:]=base
   # Native joint-space IK, target soles along stance/swing trajectories.
   for i,(side,jj,b,sign,local,rest,rot) in enumerate(refs):
    ofs=i*.5 if category=='humanoid' else ([0,.5,.75,.25][i] if mode=='walk' else [0,.5,.5,0][i])
    p=(t+ofs)%1
    if p<duty:x=(.5-p/duty)*stride;z=0
    else:
     u=(p-duty)/(1-duty);x=(-.5+u*u*(3-2*u))*stride;z=lift*np.sin(np.pi*u)**1.7
    target=rest+np.array([x,0,z]);ad=np.array([adr(j) for j in jj]);q0=base[ad].copy();br=np.array([bound(j) for j in jj])
    if category=='humanoid':
     # Prevent even the H1's allowed slight negative extension from bending the knee backward.
     if sign>0:br[1,0]=max(.025,br[1,0])
     else:br[1,1]=min(-.025,br[1,1])
    elif dname=='anybotics_anymal_c':
     # Native ANYmal mesh starts with bent legs; keep same assembly and fold branch.
     br[:,0]=np.maximum(br[:,0],q0-.75);br[:,1]=np.minimum(br[:,1],q0+.75)
    q0=np.clip(q0,br[:,0]+1e-5,br[:,1]-1e-5)
    def residual(q):
     d.qpos[ad]=q;mj.mj_forward(m,d);R=d.xmat[b].reshape(3,3);pos=d.xpos[b]+R@local
     err=(pos-target)/height
     if category=='humanoid':
      ang=Rotation.from_matrix(R@rot.T).as_rotvec()[1]
      return np.r_[err,ang*.20,(q-q0)*.012]
     return np.r_[err,(q-q0)*.012]
    opt=least_squares(residual,q0,bounds=(br[:,0],br[:,1]),max_nfev=22,ftol=2e-5,xtol=2e-5);d.qpos[ad]=opt.x;errors.append(float(np.linalg.norm(residual(opt.x)[:3])*height))
   if arms:
    for i,j in enumerate(arms):
     axis=d.xaxis[j,1];angle=(.23 if mode=='walk' else .42)*np.sin(2*np.pi*(t+i*.5));d.qpos[adr(j)]=np.clip(base[adr(j)]+angle*np.sign(axis or 1),*bound(j))
   mj.mj_forward(m,d)
   # Keep at least the stance sole near ground, eliminate vertical drift from IK residual.
   minsole=min((d.xpos[b]+d.xmat[b].reshape(3,3)@l)[2] for _,_,b,_,l,_,_ in refs)
   d.qpos[2]-=minsole;mj.mj_forward(m,d)
   frames.append(transforms())
  clips[mode]={'frames':frames,'stride':round(float(stride),4),'duty':duty}
  stats[mode]={'meanTargetErrorM':round(float(np.mean(errors)),4),'maxTargetErrorM':round(float(np.max(errors)),4)}
 data={'schema':1,'name':name,'source':f'https://github.com/google-deepmind/mujoco_menagerie/tree/{SHA}/{dname}','license':license,'category':category,'height':round(height,4),'radius':round(max(.3,float(max(hi[:2]-lo[:2])*.5)),3),'parents':parents,'bodyNames':[mj.mj_id2name(m,mj.mjtObj.mjOBJ_BODY,i) for i in range(1,m.nbody)],'idle':idle,'meshes':[entry[1] for entry in sorted(meshes.values())],'geoms':geoms,'clips':clips,'motionQA':stats}
 # NOTE metadata includes source joint ranges in radians.
 data['jointLimits']={n:val(m.jnt_range[j]) for n,j in jn.items() if n and m.jnt_limited[j]}
 output=OUT/(dname+'.json');output.write_text(json.dumps(data,separators=(',',':')))
 shutil.copyfile(P/dname/'LICENSE',OUT/(dname+'.LICENSE.txt'))
 print('EXPORTED',dname,round(output.stat().st_size/1e6,2),len(geoms),sum(x['triangles'] for x in data['meshes']),height,stats,flush=True)
 return dict(id=id,name=name,reference=name,category=category,shape='biped' if category=='humanoid' else 'quadruped',paint='#c9d1d5',dark='#29363e',accent='#92cfe0',asset=dname,license=license,source=data['source'])
if __name__=='__main__':
 result=[]
 # fast_simplification uses global native buffers; use processes, never threads.
 with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
  tasks={pool.submit(do,r):r for r in MODELS}
  for f in concurrent.futures.as_completed(tasks):
   try:result.append(f.result())
   except Exception as e:print('ERROR',tasks[f],repr(e),flush=True)
 result.sort(key=lambda x:x['category']+x['name'])
 (OUT/'manifest.js').write_text('export const realModels='+json.dumps(result,indent=2)+';\n')
 print('DONE',len(result),flush=True)
