"""
generate_professor.py
Blender Python 脚本（兼容 Blender 3.6 - 4.x）
功能：程序化构建原创 3D 魔药教授（黑色长袍、高领、近景清晰的冷峻面部），
      绑定骨骼并制作 Idle（待机）、TurnHead（转头）、LeanIn（俯身）三个动作，
      导出为 assets/models/professor.glb。

运行方式：
  blender --background --python scripts/generate_professor.py
"""

import os
import math
import bpy
from mathutils import Vector, Euler


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color, roughness=0.7, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def create_mesh_part(name, op_fn, location=(0, 0, 0), scale=(1, 1, 1), rotation=(0, 0, 0), material=None):
    op_fn()
    obj = bpy.context.active_object
    obj.name = name
    obj.location = Vector(location)
    obj.scale = Vector(scale)
    obj.rotation_euler = Euler(rotation)
    if material:
        if obj.data.materials:
            obj.data.materials[0] = material
        else:
            obj.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return obj


def build_professor_meshes():
    mat_robe = make_material("Prof_BlackRobe", (0.045, 0.05, 0.065), roughness=0.84)
    mat_collar = make_material("Prof_HighCollar", (0.03, 0.035, 0.048), roughness=0.72)
    mat_trim = make_material("Prof_SilverTrim", (0.28, 0.30, 0.34), roughness=0.35, metallic=0.75)
    mat_skin = make_material("Prof_PaleSkin", (0.76, 0.67, 0.59), roughness=0.58)
    mat_hair = make_material("Prof_DarkHair", (0.025, 0.025, 0.03), roughness=0.48)
    mat_eye_w = make_material("Prof_EyeWhite", (0.86, 0.85, 0.82), roughness=0.25)
    mat_iris = make_material("Prof_DarkIris", (0.03, 0.03, 0.04), roughness=0.12)
    mat_lip = make_material("Prof_Lip", (0.50, 0.37, 0.35), roughness=0.65)

    body_parts = []
    head_parts = []

    # 1. 黑色长袍下摆与躯干（立领长袍剪影）
    body_parts.append(create_mesh_part(
        "Robe_Skirt",
        lambda: bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=0.38, radius2=0.22, depth=1.08),
        location=(0, 0, 0.54), material=mat_robe
    ))
    body_parts.append(create_mesh_part(
        "Robe_Torso",
        lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.21, depth=0.46),
        location=(0, 0, 1.24), scale=(1.15, 0.82, 1.0), material=mat_robe
    ))
    # 宽肩披风与银扣
    body_parts.append(create_mesh_part(
        "Robe_Shoulders",
        lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.25),
        location=(0, 0, 1.42), scale=(1.22, 0.72, 0.45), material=mat_robe
    ))
    for i in range(4):
        body_parts.append(create_mesh_part(
            f"Robe_Button_{i}",
            lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.014),
            location=(0, -0.175, 1.38 - i * 0.085), material=mat_trim
        ))

    # 2. 硬挺高领（向后与两侧包覆颈部，前方留出清晰下颌空间防止近景穿模）
    body_parts.append(create_mesh_part(
        "High_Collar_Back",
        lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.145, depth=0.16),
        location=(0, 0.025, 1.50), scale=(1.05, 0.92, 1.0), material=mat_collar
    ))
    # 左右垂臂
    for side, sgn in (("L", -1), ("R", 1)):
        body_parts.append(create_mesh_part(
            f"Robe_Arm_{side}",
            lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.072, depth=0.58),
            location=(sgn * 0.27, -0.02, 1.15), rotation=(0.08, sgn * 0.14, 0), material=mat_robe
        ))
        body_parts.append(create_mesh_part(
            f"Hand_{side}",
            lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.045),
            location=(sgn * 0.30, -0.04, 0.85), scale=(0.8, 1.1, 1.2), material=mat_skin
        ))

    # 3. 头部与近景清晰可辨的严肃面部五官（朝向 -Y 方向，导出 glTF 后为 +Z）
    head_parts.append(create_mesh_part(
        "Neck",
        lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.068, depth=0.14),
        location=(0, 0, 1.52), material=mat_skin
    ))
    head_parts.append(create_mesh_part(
        "Head_Skull",
        lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=20, radius=0.125),
        location=(0, 0, 1.66), scale=(0.88, 0.98, 1.15), material=mat_skin
    ))
    # 下颌骨轮廓
    head_parts.append(create_mesh_part(
        "Head_Jaw",
        lambda: bpy.ops.mesh.primitive_cone_add(vertices=18, radius1=0.095, radius2=0.042, depth=0.12),
        location=(0, -0.015, 1.56), rotation=(math.pi, 0, 0), scale=(0.95, 0.85, 1.0), material=mat_skin
    ))
    # 高挺鹰钩鼻梁
    head_parts.append(create_mesh_part(
        "Face_Nose",
        lambda: bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.024, radius2=0.008, depth=0.068),
        location=(0, -0.122, 1.645), rotation=(math.radians(78), 0, 0), scale=(0.85, 1.0, 1.0), material=mat_skin
    ))
    # 微蹙的深色眉骨与深邃双眼
    for side, sgn in (("L", -1), ("R", 1)):
        head_parts.append(create_mesh_part(
            f"Face_Brow_{side}",
            lambda: bpy.ops.mesh.primitive_cube_add(size=0.048),
            location=(sgn * 0.042, -0.106, 1.696), scale=(1.05, 0.25, 0.20),
            rotation=(0, sgn * math.radians(10), 0), material=mat_hair
        ))
        head_parts.append(create_mesh_part(
            f"Face_EyeWhite_{side}",
            lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.016),
            location=(sgn * 0.040, -0.106, 1.672), scale=(1.1, 0.6, 0.72), material=mat_eye_w
        ))
        head_parts.append(create_mesh_part(
            f"Face_Pupil_{side}",
            lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.0085),
            location=(sgn * 0.040, -0.115, 1.672), scale=(1.0, 0.5, 1.0), material=mat_iris
        ))
    # 紧抿的严肃嘴唇
    head_parts.append(create_mesh_part(
        "Face_Mouth",
        lambda: bpy.ops.mesh.primitive_cube_add(size=0.056),
        location=(0, -0.104, 1.592), scale=(1.05, 0.22, 0.16), material=mat_lip
    ))
    # 齐肩微垂的黑发（中分贴合头侧）
    head_parts.append(create_mesh_part(
        "Hair_Top",
        lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.132),
        location=(0, 0.012, 1.695), scale=(0.94, 1.02, 0.96), material=mat_hair
    ))
    for side, sgn in (("L", -1), ("R", 1)):
        head_parts.append(create_mesh_part(
            f"Hair_Curtain_{side}",
            lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.048, depth=0.25),
            location=(sgn * 0.108, 0.01, 1.60), scale=(0.62, 1.15, 1.0),
            rotation=(0, sgn * math.radians(-8), 0), material=mat_hair
        ))

    return body_parts, head_parts


def build_armature_and_bind(body_parts, head_parts):
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "Professor_Rig"
    arm = arm_obj.data

    edit_bones = arm.edit_bones
    root = edit_bones[0]
    root.name = "Root"
    root.head = Vector((0, 0, 0))
    root.tail = Vector((0, 0, 0.6))

    spine = edit_bones.new("Spine")
    spine.head = Vector((0, 0, 0.6))
    spine.tail = Vector((0, 0, 1.48))
    spine.parent = root

    head = edit_bones.new("Head")
    head.head = Vector((0, 0, 1.48))
    head.tail = Vector((0, 0, 1.82))
    head.parent = spine

    bpy.ops.object.mode_set(mode="OBJECT")

    def parent_to_bone(objs, bone_name):
        for o in objs:
            o.parent = arm_obj
            o.parent_type = "BONE"
            o.parent_bone = bone_name
            # 保持世界变换不变
            o.matrix_parent_inverse = (arm_obj.matrix_world @ arm_obj.pose.bones[bone_name].matrix).inverted()

    parent_to_bone(body_parts, "Spine")
    parent_to_bone(head_parts, "Head")
    return arm_obj


def add_action(arm_obj, name, keyframes):
    """
    keyframes: dict of { bone_name: [ (frame, (rx_deg, ry_deg, rz_deg), (tx, ty, tz)), ... ] }
    """
    action = bpy.data.actions.new(name=name)
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()
    arm_obj.animation_data.action = action

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)

    for bone_name, frames in keyframes.items():
        pb = arm_obj.pose.bones[bone_name]
        for frame, rot_deg, loc in frames:
            bpy.context.scene.frame_set(frame)
            pb.rotation_euler = tuple(math.radians(a) for a in rot_deg)
            pb.location = Vector(loc)
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
            pb.keyframe_insert(data_path="location", frame=frame)

    bpy.ops.object.mode_set(mode="OBJECT")
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, int(action.frame_range[0]), action)
    strip.name = name


def create_animations(arm_obj):
    # 1. Idle（待机：克制的缓慢呼吸与微微稳立）
    add_action(arm_obj, "Idle", {
        "Spine": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (30, (1.2, 0.0, 0.0), (0, 0, 0.008)),
            (60, (0.0, 0.0, 0.0), (0, 0, 0)),
        ],
        "Head": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (30, (-1.0, 0.0, 1.5), (0, 0, 0)),
            (60, (0.0, 0.0, 0.0), (0, 0, 0)),
        ],
    })

    # 2. TurnHead（转头：玩家靠近时冷峻转头看向玩家）
    add_action(arm_obj, "TurnHead", {
        "Spine": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (20, (0.0, 0.0, 6.0), (0, 0, 0)),
            (40, (0.0, 0.0, 6.0), (0, 0, 0)),
        ],
        "Head": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (18, (4.0, 0.0, 24.0), (0, 0, 0)),
            (40, (4.0, 0.0, 24.0), (0, 0, 0)),
        ],
    })

    # 3. LeanIn（俯身：倒错药水时的近景压迫感俯身训话，约 1 秒）
    add_action(arm_obj, "LeanIn", {
        "Spine": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (10, (16.0, 0.0, 0.0), (0, -0.06, -0.02)),
            (24, (14.0, 0.0, 0.0), (0, -0.05, -0.02)),
            (32, (0.0, 0.0, 0.0), (0, 0, 0)),
        ],
        "Head": [
            (1, (0.0, 0.0, 0.0), (0, 0, 0)),
            (10, (-10.0, 0.0, 0.0), (0, 0, 0)),
            (24, (-8.0, 0.0, 0.0), (0, 0, 0)),
            (32, (0.0, 0.0, 0.0), (0, 0, 0)),
        ],
    })


def export_glb(output_path):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format="GLB",
        export_animations=True,
        export_nla_strips=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    print(f"Exported professor GLB to: {output_path}")


def main():
    clear_scene()
    body_parts, head_parts = build_professor_meshes()
    arm_obj = build_armature_and_bind(body_parts, head_parts)
    create_animations(arm_obj)

    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    out_path = os.path.join(project_root, "assets", "models", "professor.glb")
    export_glb(out_path)


if __name__ == "__main__":
    main()
