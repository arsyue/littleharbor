"""Blender Cycles stills. All originals are built from the same models as the browser game."""
import bpy, math, os, pathlib, json, gzip, time, sys
from mathutils import Matrix, Vector
from math import sin, cos, radians
base=pathlib.Path(__file__).resolve().parent.parent
dest=base/'site'/'art'
out=base/'build'
dest.mkdir(parents=True,exist_ok=True)
(out/'blend').mkdir(exist_ok=True)
# Convert the right-handed browser coordinates to Blender Z up.
basis=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def cv(xyz):
    return Vector((xyz[0],-xyz[2],xyz[1]))
def asmat(values):
    return Matrix([values[i:i+4] for i in (0,4,8,12)]).transposed()
def look(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def addlight(name,typ,loc,energy,color,size=1,dest=None):
    l=bpy.data.lights.new(name,typ)
    l.energy=energy
    l.color=color
    if typ=='AREA':
        l.shape='DISK'
        l.size=size
    else:
        l.shadow_soft_size=size
    o=bpy.data.objects.new(name,l)
    bpy.context.scene.collection.objects.link(o)
    o.location=cv(loc)
    if dest is not None:look(o,cv(dest))
    return o
def run(data):
    start=time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name=data['english']
    hero=data['cover']
    slug=data['id']
    route=data['route']
    materials={}
    objects={}
    def material(rgb,em,met):
        ky=tuple(rgb)+(em,met)
        if ky in materials:return materials[ky]
        name='Light' if em>.4 else ('Brass' if met else 'Pigment')
        ma=bpy.data.materials.new(name)
        ma.diffuse_color=tuple(rgb)+(1,)
        ma.use_nodes=True
        bsdf=ma.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value=tuple(rgb)+(1,)
        bsdf.inputs['Roughness'].default_value=.41 if met else .62
        bsdf.inputs['Metallic'].default_value=met
        if em:
            bsdf.inputs['Emission Color'].default_value=tuple(rgb)+(1,)
            bsdf.inputs['Emission Strength'].default_value=em*2.65
        materials[ky]=ma
        return ma
    geos=data['geos']
    geo_cache=[]
    for g in geos:
        v=g['vertices'];f=g['indices']
        geo_cache.append(([Vector(v[j:j+3]) for j in range(0,len(v),3)],[tuple(f[j:j+3]) for j in range(0,len(f),3)]))
    for i,(layer,geom,colour,emission,metal,transform) in enumerate(data['models']):
        if layer not in objects:
            objects[layer]=[[],[],[],[]]
        verts,tris,slots,indices=objects[layer]
        ma=material(colour,emission,metal)
        if ma not in slots: slots.append(ma)
        m=basis @ asmat(transform)
        vs,fs=geo_cache[geom]
        n=len(verts)
        verts.extend(m @ v for v in vs)
        tris.extend((a+n,b+n,c+n) for a,b,c in fs)
        indices.extend([slots.index(ma)]*len(fs))
    for name,(verts,tris,materials_,inds) in objects.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],tris)
        for ma in materials_:mesh.materials.append(ma)
        mesh.polygons.foreach_set('material_index',inds)
        mesh.update()
        o=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(o)
        # Preserve the low-poly facets. Wedge bevels catch a fine rim on furniture.
        if name!='Scenery':
            mod=o.modifiers.new('Weld shared seams','WELD')
            mod.merge_threshold=.00009
            bevel=o.modifiers.new('Crafted edges','BEVEL')
            bevel.width=.009
            bevel.segments=2
            bevel.limit_method='ANGLE'
            bevel.angle_limit=radians(38)
            bevel.harden_normals=True
    world=bpy.data.worlds.new('Moonlit air')
    scene.world=world
    world.use_nodes=True
    bg=world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value=(.146,.216,.408,1)
    bg.inputs['Strength'].default_value=.66
    addlight('Warm key','AREA',(-4.2,8.7,5.5),1120 if hero else 1260,(1,.785,.602),5.8,(0,1,0))
    addlight('Sky fill','AREA',(6,5.7,3.1),690,(.45,.74,1),5.4,(0,1,0))
    addlight('Moon rim','AREA',(2.2,5.6,-5),1390,(.51,.758,1),4,(0,1,0))
    for spec in data['lamps']:
        if spec['kind']!='halo':continue
        col=spec['color']
        rgb=[((col>>n)&255)/255 for n in (16,8,0)]
        xyz=list(spec['at'])
        xyz[1]+=.085
        xyz[2]+=.144
        rad=spec['size']
        power=6.7*rad**1.9
        if hero and rad>2.8:power=54
        addlight('Practical','POINT',xyz,power,rgb,min(.42,.09*rad))
    ca=bpy.data.cameras.new('Diorama')
    cam=bpy.data.objects.new('Diorama',ca)
    scene.collection.objects.link(cam)
    scene.camera=cam
    ca.type='ORTHO'
    ca.ortho_scale=10.16 if hero else 14.16
    yaw=[.456,.224,.46][route] if hero else .358
    elev=.392 if hero else .576
    z=([1.68,1.474,1.337][route] if hero else 1.095)
    aim=Vector((0,0,z))
    cam.location=aim+cv([sin(yaw)*cos(elev)*22,sin(elev)*22,cos(yaw)*cos(elev)*22])
    look(cam,aim)
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=int(os.environ.get('HERO_SAMPLES','24') if hero else os.environ.get('CHAPTER_SAMPLES','12'))
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=2
    scene.cycles.transparent_max_bounces=3
    scene.cycles.sample_clamp_indirect=5
    scene.render.resolution_x=1280 if hero else 864
    scene.render.resolution_y=1280 if hero else 648
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=94
    scene.render.filepath=str(dest/(slug+'.webp'))
    scene.view_settings.view_transform='AgX'
    try:scene.view_settings.look='AgX - Medium High Contrast'
    except TypeError:pass
    scene.view_settings.exposure=.34
    scene.use_nodes=True
    tree=scene.node_tree
    tree.nodes.clear()
    source=tree.nodes.new('CompositorNodeRLayers')
    glow=tree.nodes.new('CompositorNodeGlare')
    glow.glare_type='FOG_GLOW';glow.quality='HIGH';glow.threshold=1.58;glow.size=7;glow.mix=-.55
    result=tree.nodes.new('CompositorNodeComposite')
    tree.links.new(source.outputs['Image'],glow.inputs['Image'])
    tree.links.new(glow.outputs['Image'],result.inputs['Image'])
    source.location=(-330,0);result.location=(330,0)
    scene.render.filepath='//'+slug+'.webp'
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'blend'/(slug+'.blend')),compress=True)
    scene.render.filepath=str(dest/(slug+'.webp'))
    bpy.ops.render.render(write_still=True)
    assert (dest/(slug+'.webp')).stat().st_size>2500
    info={'name':slug,'objects':len(objects),'meshes':len(data['models']),'samples':scene.cycles.samples,'seconds':round(time.time()-start,1),'resolution':[scene.render.resolution_x,scene.render.resolution_y]}
    print('WORD_ART',json.dumps(info),flush=True)
    return info
if __name__=='__main__':
    jobs=sorted((out/'geometry').glob('*.json.gz'),key=lambda f:(not f.name.startswith('cover'),f.name))
    if os.environ.get('ONE_SCENE'):jobs=[p for p in jobs if p.name.startswith(os.getenv('ONE_SCENE'))]
    selected=set(filter(None,os.environ.get('STUDIO_ONLY','').split(',')))
    stats=[]
    if selected:
        import zipfile
        previous=json.loads((dest/'manifest.json').read_text())
        saved={s['name']:s for s in previous['scenes']}
        assert previous['version']==bpy.app.version_string
        assert selected <= {f.name.split('.')[0] for f in jobs}
        with zipfile.ZipFile(base/'studio'/'Wordbound-Blender.zip') as archive:
            for f in jobs:
                slug=f.name.split('.')[0]
                if slug in selected:
                    continue
                assert slug.isalnum() and slug in saved and (dest/(slug+'.webp')).is_file()
                (out/'blend'/(slug+'.blend')).write_bytes(archive.read(slug+'.blend'))
                stats.append(saved[slug])
        jobs=[f for f in jobs if f.name.split('.')[0] in selected]
    print('Using Blender',bpy.app.version_string,'for',len(jobs),'scenes',flush=True)
    for f in jobs:
        with gzip.open(f,'rt') as source:
            stats.append(run(json.load(source)))
    (dest/'manifest.json').write_text(json.dumps({'engine':'Blender Cycles','version':bpy.app.version_string,'scenes':stats},indent=2))
