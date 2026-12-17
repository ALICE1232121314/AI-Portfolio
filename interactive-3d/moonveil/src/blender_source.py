"""Reopen the shipping geometry as an editable neutral Blender source. No camera decals."""
import bpy,numpy as np,sys,os
from pathlib import Path
sys.path.insert(0,str(Path.cwd()/'qa'))
from assetdata import *
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE'
colors={'face':'ffefe6','skin':'ffeadf','ear':'ffdddb','stock':'ffece6','ink':'34233d','brow':'a5798c','lid':'975c6d','petal':'efbeca','lip':'995454','nose':'a57579','hair':'f2edff','shadehair':'c9bce4','wing':'d5c6e9','silver':'a59bb8','sole':'847a9b','gem':'9777cb','lining':'d9cfe8','rim':'594972','iris':'957dc3'}
materials={}
for m in P:
 name=m['name'];mat=m['mat'];n=m['nv'];verts=mesh(m);faces=F[m['t']:m['t']+m['nt']].astype(int)-m['v'];g=bpy.data.meshes.new(name);xyz=verts[:,[0,2,1]]*[.001,-.001,.001];g.from_pydata(xyz.tolist(),[],faces.tolist());g.update();o=bpy.data.objects.new(name,g);sc.collection.objects.link(o);g.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool));uv=g.uv_layers.new(name='UVMap');coords=verts[:,6:8].copy()
 if mat=='iris':
  coords[:,0]=.5+.25*coords[:,0]*np.sign(verts[:,0]);coords[:,1]=.5-.5*coords[:,1]
 uv.data.foreach_set('uv',coords[faces.ravel()].astype('f4').ravel());norms=verts[:,[3,5,4]]*[1,-1,1];g.normals_split_custom_set_from_vertices(norms.tolist())
 if mat not in materials:
  mm=bpy.data.materials.new(mat);rgb=bytes.fromhex(colors.get(mat,'faf7ff'));mm.diffuse_color=tuple((q/255)**2.2 for q in rgb)+(1,);mm.use_nodes=True;bs=mm.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=mm.diffuse_color;bs.inputs['Roughness'].default_value=.42;bs.inputs['Metallic'].default_value=.68 if mat in ('silver','sole') else 0;materials[mat]=mm
  if mat=='iris':
   eye=bpy.data.images.load(str(Path.cwd()/'build/Iris.png'));eye.pack();eye.filepath_raw='//Iris.png'
   for packed in eye.packed_files:packed.filepath='//Iris.png'
   node=mm.node_tree.nodes.new('ShaderNodeTexImage');node.image=eye;node.location=(-360,255);mm.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color']);mm.diffuse_color=(1,1,1,1)
 g.materials.append(materials[mat]);o['WebGL_group']=mat;o['Face_count']=m['nt']
sc['Note']='Geometry source. The offline .html provides the NPR shader, iris, shadow pass and inking.';sc['WebGL_SHA256']=hashlib.sha256(p.read_bytes()).hexdigest();out=Path.cwd()/'build';out.mkdir(exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
for screen in bpy.data.screens:
 for area in screen.areas:
  for space in area.spaces:
   if space.type=='FILE_BROWSER' and space.params:space.params.directory=b'//'
   if space.type=='VIEW_3D':
    space.overlay.show_overlays=False;space.shading.type='SOLID';space.shading.color_type='TEXTURE';space.shading.light='STUDIO';space.shading.show_specular_highlight=False
    space.region_3d.view_location=(0,0,.91);space.region_3d.view_rotation=(.70710678,.70710678,0,0);space.region_3d.view_distance=2.30;space.region_3d.view_perspective='ORTHO'

bpy.ops.wm.save_as_mainfile(filepath=str(out/'Moonveil-V2.blend'),compress=True,relative_remap=False);bpy.ops.export_scene.gltf(filepath=str(out/'Moonveil-V2.glb'),export_format='GLB',export_yup=True,export_apply=False,export_extras=False)
bpy.ops.wm.open_mainfile(filepath=str(out/'Moonveil-V2.blend'));assert sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH')==len(F);print('REOPENED',len(F),'faces',len(P),'parts',flush=True)
report={'sha':hashlib.sha256(p.read_bytes()).hexdigest(),'version':bpy.app.version_string}
assert bpy.context.scene['WebGL_SHA256']==report['sha']
for fmt in ['blend','glb']:
 if fmt=='glb':
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(out/'Moonveil-V2.glb'),disable_bone_shape=True)
 report[fmt]=sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH');assert report[fmt]==len(F)
 report[fmt+'_sha']=hashlib.sha256((out/('Moonveil-V2.'+fmt)).read_bytes()).hexdigest()
 pics=[im for im in bpy.data.images if im.type=='IMAGE' and im.packed_file];assert pics and tuple(pics[0].size)==(4096,2048)
 if fmt=='blend':
  for im in pics:assert im.filepath_raw.startswith('//') and all(pf.filepath.startswith('//') for pf in im.packed_files)
  for screen in bpy.data.screens:
   for area in screen.areas:
    for space in area.spaces:
     if space.type=='FILE_BROWSER' and space.params:assert b'Users' not in space.params.directory
print('Validation',report);Path('proof/model.json').write_text(json.dumps(report,indent=2))
