# Junta e alivia os modelos CC0 da Poly Haven: blender -b --factory-startup -P bomba/ferramentas/modelos.py -- <pasta dos gltf> bomba/a
import bpy, sys, os
ent, sai = sys.argv[sys.argv.index('--') + 1:]
L = { 'pistola':('service_pistol', lambda n: n.endswith('_a') or n.endswith('loaded'), .35, 512), 'ferrolho':('bolt_action_rifle_7_62', lambda n: 'bullet' not in n and 'bolt_b' not in n, .45, 1024), 'faca':('machete', lambda n: True, .5, 512), 'barril':('Barrel_02', lambda n: True, .5, 512), 'caixa':('old_military_crate', lambda n: n.endswith('_a') and 'cloth' not in n, .5, 512) }
for nome, (src, quer, q, lado) in L.items():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{ent}/{src}/{src}.gltf')
    obs = [o for o in bpy.data.objects if o.type == 'MESH']; print(nome, [(o.name, [round(v, 3) for v in o.matrix_world.translation]) for o in obs])
    for o in obs:
        if not quer(o.name): bpy.data.objects.remove(o); continue
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = q
    for im in bpy.data.images:
        if im.size[0] > lado: im.scale(lado, lado)
    bpy.ops.export_scene.gltf(filepath=f'{sai}/{nome}.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=80, export_apply=True)
