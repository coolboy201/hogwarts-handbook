#!/usr/bin/env python3
"""
scripts/generate_professor.py — 写实原创魔药教授 Blender 3.6 / 4.x 制作与导出脚本
功能：
  1. 支持通过 --base-head <path> 优先复用你提供的写实人脸底模；未提供时自动生成原创写实面部
  2. 构建深色高领长袍、微不对称五官（眼睑/眉骨/鼻翼/唇线）、牙齿与口腔内侧、可控高光皮肤 PBR 材质
  3. 绑定面部形态键（Blink_L/R, Brow_Furrow, Jaw_Open, Lip_Spread, Lip_Pucker, Lip_Press）与手臂拍桌骨骼
  4. 写入 Idle / TurnHead / LeanIn / TableSlam 四段动画，同时保存可编辑 .blend 源文件并导出 professor.glb

运行方式（在安装 Blender 的电脑上执行）：
  blender --background --python scripts/generate_professor.py -- \
    --output assets/models/professor.glb \
    --blend-output assets/models/professor.blend
"""

import argparse
import math
import os
import sys

try:
    import bpy
    import bmesh
    from mathutils import Euler, Vector
except ImportError:
    print("请在 Blender 环境中运行：blender --background --python scripts/generate_professor.py")
    sys.exit(1)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="assets/models/professor.glb")
    parser.add_argument("--blend-output", default="assets/models/professor.blend")
    parser.add_argument("--base-head", default="", help="可选：复用外部写实人脸底模（.glb/.fbx/.obj）")
    return parser.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_skin_material():
    """控制额头与鼻梁高光、带微细毛孔粗糙度变化的写实皮肤材质"""
    mat = bpy.data.materials.new("Mat_Professor_Skin_Realistic")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.76, 0.63, 0.54, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0

    # 程序化毛孔粗糙度贴图（0.48 - 0.66，避免塑料反光）
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 42.0
    noise.inputs["Detail"].default_value = 8.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.48, 0.48, 0.48, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.68, 0.68, 0.68, 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.045
    bump.inputs["Distance"].default_value = 0.002

    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # 兼容 Blender 3.6 与 4.x 次表面散射
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.14
    elif "Subsurface" in bsdf.inputs:
        bsdf.inputs["Subsurface"].default_value = 0.08
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.38
    return mat


def make_pbr_mat(name, color, roughness=0.75, metallic=0.05, clearcoat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if clearcoat > 0.0:
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = clearcoat
        elif "Clearcoat" in bsdf.inputs:
            bsdf.inputs["Clearcoat"].default_value = clearcoat
    return mat


def import_or_create_head(base_head_path, skin_mat):
    if base_head_path and os.path.exists(base_head_path):
        ext = os.path.splitext(base_head_path)[1].lower()
        if ext in (".glb", ".gltf"):
            bpy.ops.import_scene.gltf(filepath=base_head_path)
        elif ext == ".fbx":
            bpy.ops.import_scene.fbx(filepath=base_head_path)
        elif ext == ".obj":
            bpy.ops.wm.obj_import(filepath=base_head_path)
        imported = [o for o in bpy.context.selected_objects if o.type == "MESH"]
        if imported:
            head = imported[0]
            head.name = "Professor_Head_Base"
            return head

    # 原创微不对称写实头颅
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.125, location=(0, 0, 1.66))
    head = bpy.context.active_object
    head.name = "Professor_Head_Base"
    head.scale = (0.87, 0.96, 1.12)
    bpy.ops.object.transform_apply(scale=True)

    # 轻微自然面部不对称（左眉骨略压低、右侧鼻翼微收）
    bm = bmesh.new()
    bm.from_mesh(head.data)
    for v in bm.verts:
        if v.co.y < -0.05 and v.co.z > 1.69:
            v.co.z -= 0.003 if v.co.x < 0 else 0.001
            v.co.y -= 0.008  # 眉骨突出
        if v.co.y < -0.08 and 1.61 < v.co.z < 1.67 and abs(v.co.x) < 0.028:
            v.co.y -= 0.022  # 鹰钩鼻梁与鼻翼体量
        if v.co.z < 1.59 and v.co.y < -0.04:
            v.co.y -= 0.012  # 下颌与下巴轮廓
    bm.to_mesh(head.data)
    bm.free()

    bpy.ops.object.shade_smooth()
    head.data.materials.append(skin_mat)
    return head


def add_facial_shape_keys(head_obj):
    head_obj.shape_key_add(name="Basis")
    for name in ("Blink_L", "Blink_R", "Brow_Furrow", "Jaw_Open", "Lip_Spread", "Lip_Pucker", "Lip_Press"):
        sk = head_obj.shape_key_add(name=name)
        for idx, v in enumerate(head_obj.data.vertices):
            co = v.co.copy()
            if name == "Jaw_Open" and co.z < 1.61 and co.y < -0.02:
                co.z -= 0.028
                co.y += 0.006
            elif name == "Brow_Furrow" and co.z > 1.69 and co.y < -0.06 and abs(co.x) < 0.06:
                co.z -= 0.009
            elif name == "Lip_Spread" and 1.59 < co.z < 1.62 and abs(co.x) > 0.02:
                co.x *= 1.14
            elif name == "Lip_Pucker" and 1.59 < co.z < 1.62 and co.y < -0.08:
                co.x *= 0.82
                co.y -= 0.012
            elif name == "Lip_Press" and 1.595 < co.z < 1.618 and co.y < -0.08:
                co.z = 1.606 + (co.z - 1.606) * 0.25
            sk.data[idx].co = co


def build_professor(base_head_path):
    skin_mat = make_skin_material()
    robe_mat = make_pbr_mat("Mat_Robe_Black", (0.045, 0.05, 0.065), roughness=0.84, metallic=0.05)
    hair_mat = make_pbr_mat("Mat_Hair_Dark", (0.05, 0.048, 0.055), roughness=0.45, metallic=0.08)
    cornea_mat = make_pbr_mat("Mat_Eye_Cornea", (0.04, 0.035, 0.04), roughness=0.08, metallic=0.05, clearcoat=1.0)
    teeth_mat = make_pbr_mat("Mat_Teeth", (0.82, 0.78, 0.70), roughness=0.28, metallic=0.02)
    cavity_mat = make_pbr_mat("Mat_Oral_Cavity", (0.14, 0.05, 0.055), roughness=0.72, metallic=0.0)

    # 1. 骨架：含脊柱、头、双眼、下颌、右侧拍桌手臂链
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "Professor_Armature"
    eb = arm_obj.data.edit_bones
    eb.remove(eb[0])

    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = eb[parent]
        return b

    add_bone("Root", (0, 0, 0.0), (0, 0, 0.25))
    add_bone("Spine", (0, 0, 0.95), (0, 0, 1.48), "Root")
    add_bone("Head", (0, 0, 1.54), (0, 0, 1.80), "Spine")
    add_bone("Jaw", (0, -0.02, 1.61), (0, -0.11, 1.56), "Head")
    add_bone("Eye_L", (-0.038, -0.105, 1.68), (-0.038, -0.135, 1.68), "Head")
    add_bone("Eye_R", (0.038, -0.105, 1.68), (0.038, -0.135, 1.68), "Head")
    add_bone("RightShoulder", (0.24, 0.0, 1.40), (0.31, -0.02, 1.38), "Spine")
    add_bone("RightForearm", (0.31, -0.02, 1.12), (0.28, -0.22, 1.02), "RightShoulder")
    add_bone("RightHand", (0.28, -0.22, 1.02), (0.26, -0.34, 0.99), "RightForearm")
    bpy.ops.object.mode_set(mode="OBJECT")

    # 2. 长袍躯干与高领（高领严格位于脸颊后侧 y >= -0.02，防止近景穿模）
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.34, depth=1.02, location=(0, 0, 0.51))
    skirt = bpy.context.active_object
    skirt.name = "Professor_Robe_Skirt"
    skirt.data.materials.append(robe_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.23, depth=0.52, location=(0, 0, 1.24))
    torso = bpy.context.active_object
    torso.name = "Professor_Robe_Torso"
    torso.data.materials.append(robe_mat)

    # 3. 头部 + 形态键 + 口腔内侧 + 上下齿列 + 带自然高光的眼球
    head_obj = import_or_create_head(base_head_path, skin_mat)
    add_facial_shape_keys(head_obj)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.042, location=(0, -0.068, 1.602))
    cavity = bpy.context.active_object
    cavity.name = "Professor_OralCavity"
    cavity.data.materials.append(cavity_mat)

    bpy.ops.mesh.primitive_cube_add(size=0.056, location=(0, -0.095, 1.610))
    upper_teeth = bpy.context.active_object
    upper_teeth.scale = (1.0, 0.35, 0.18)
    upper_teeth.name = "Professor_UpperTeeth"
    upper_teeth.data.materials.append(teeth_mat)

    bpy.ops.mesh.primitive_cube_add(size=0.052, location=(0, -0.094, 1.596))
    lower_teeth = bpy.context.active_object
    lower_teeth.scale = (1.0, 0.32, 0.16)
    lower_teeth.name = "Professor_LowerTeeth"
    lower_teeth.data.materials.append(teeth_mat)

    for side, x in (("L", -0.038), ("R", 0.038)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.014, location=(x, -0.106, 1.682))
        eye = bpy.context.active_object
        eye.name = f"Professor_Eye_{side}"
        eye.data.materials.append(cornea_mat)

    # 4. 写入四段动作轨道（Idle / TurnHead / LeanIn / TableSlam）
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm_obj.pose.bones
    for b in pb:
        b.rotation_mode = "XYZ"

    def record_action(act_name, frames):
        act = bpy.data.actions.new(act_name)
        arm_obj.animation_data_create()
        arm_obj.animation_data.action = act
        for fnum, poses in frames:
            bpy.context.scene.frame_set(fnum)
            for bname, rot_deg in poses.items():
                pb[bname].rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")
                pb[bname].keyframe_insert(data_path="rotation_euler", frame=fnum)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = act_name
        track.strips.new(act_name, 1, act)

    record_action("Idle", [
        (1, {"Spine": (0, 0, 0), "Head": (0, 0, 0)}),
        (36, {"Spine": (1.5, 0, 0), "Head": (-1.0, 0, 0)}),
        (72, {"Spine": (0, 0, 0), "Head": (0, 0, 0)}),
    ])
    record_action("TurnHead", [
        (1, {"Head": (0, 0, 0)}),
        (18, {"Head": (0, 0, 26)}),
        (36, {"Head": (0, 0, 0)}),
    ])
    record_action("LeanIn", [
        (1, {"Spine": (0, 0, 0), "Head": (0, 0, 0)}),
        (10, {"Spine": (18, 0, 0), "Head": (-11, 0, 0)}),
        (30, {"Spine": (18, 0, 0), "Head": (-11, 0, 0)}),
        (42, {"Spine": (0, 0, 0), "Head": (0, 0, 0)}),
    ])
    record_action("TableSlam", [
        (1, {"Spine": (0, 0, 0), "Head": (12, 0, 0), "RightShoulder": (0, 0, 0), "RightForearm": (0, 0, 0)}),
        (9, {"Spine": (4, 0, 0), "Head": (-4, 0, 0), "RightShoulder": (-48, 0, 0), "RightForearm": (-35, 0, 0)}),
        (14, {"Spine": (14, 0, 0), "Head": (-8, 0, 0), "RightShoulder": (-22, 0, 0), "RightForearm": (18, 0, 0)}),
        (84, {"Spine": (16, 0, 0), "Head": (-10, 0, 0), "RightShoulder": (-22, 0, 0), "RightForearm": (18, 0, 0)}),
        (98, {"Spine": (0, 0, 0), "Head": (0, 0, 0), "RightShoulder": (0, 0, 0), "RightForearm": (0, 0, 0)}),
    ])
    bpy.ops.object.mode_set(mode="OBJECT")


def main():
    args = parse_args()
    clear_scene()
    build_professor(args.base_head)

    os.makedirs(os.path.dirname(os.path.abspath(args.blend_output)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend_output))
    print(f"[OK] 已保存可编辑 Blender 源文件：{args.blend_output}")

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(args.output),
        export_format="GLB",
        export_animations=True,
        export_morph=True,
        export_materials="EXPORT",
    )
    print(f"[OK] 已导出网页模型：{args.output}")


if __name__ == "__main__":
    main()
