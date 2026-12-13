"""Generate editable potion props in Blender, then export their GLB.

Run from the project root with Blender in background mode.
"""
from pathlib import Path
from math import cos, pi, sin

import bpy


ROOT = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness, metallic=0.0):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return result


def lathe(name, profile, finish, offset=(0, 0, 0), segments=96):
    vertices = [
        (r * cos(2 * pi * i / segments), r * sin(2 * pi * i / segments), z)
        for r, z in profile
        for i in range(segments)
    ]
    quads = [
        (row * segments + i, row * segments + (i + 1) % segments,
         (row + 1) * segments + (i + 1) % segments, (row + 1) * segments + i)
        for row in range(len(profile) - 1)
        for i in range(segments)
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], quads)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = offset
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(finish)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def torus(name, center, radius, thickness, finish, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64, minor_segments=16, major_radius=radius,
        minor_radius=thickness, location=center, rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(finish)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


iron = material("Blackened iron", (0.105, 0.12, 0.135), 0.38, 0.8)
brass = material("Aged brass", (0.43, 0.22, 0.065), 0.37, 0.81)
cork = material("Cork", (0.29, 0.16, 0.08), 0.84)
lathe("Cauldron", [
    (0.001, 0), (0.27, 0.012), (0.39, 0.09), (0.47, 0.25), (0.50, 0.37),
    (0.46, 0.50), (0.48, 0.53), (0.47, 0.55), (0.43, 0.55), (0.429, 0.51),
    (0.404, 0.35), (0.35, 0.21), (0.23, 0.087), (0.001, 0.083),
], iron)
torus("Cast brass rim", (0, 0, 0.54), 0.455, 0.029, brass)
for side in (-1, 1):
    torus("Cauldron handle", (side * 0.49, 0, 0.36), 0.1, 0.023, iron, (pi / 2, 0, 0))

for index, (name, color, radius, height) in enumerate([
    ("Birch Ash", (0.62, 0.68, 0.70), 0.16, 0.51),
    ("Moondew", (0.22, 0.44, 0.72), 0.13, 0.61),
    ("Glow Moss", (0.74, 0.48, 0.12), 0.18, 0.43),
]):
    finish = material(name + " glass", color, 0.16)
    finish.node_tree.nodes.get("Principled BSDF").inputs["Transmission Weight"].default_value = 0.83
    x = -0.58 + index * 0.58
    lathe(name, [(0.001, 0), (radius * 0.9, 0), (radius, 0.05),
                 (radius * 0.97, height - 0.14), (0.065, height - 0.08),
                 (0.062, height), (0.052, height), (0.052, height - 0.11)],
          finish, (x, 0.95, 0))
    torus(name + " neck ring", (x, 0.95, height - 0.039), 0.065, 0.013, brass)
    lathe(name + " cork", [(0.001, 0), (0.049, 0), (0.058, 0.069), (0.001, 0.069)],
          cork, (x, 0.95, height - 0.024))

bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "potions-props.blend"))
bpy.ops.export_scene.gltf(filepath=str(ROOT / "potions-props.glb"), export_format="GLB")
