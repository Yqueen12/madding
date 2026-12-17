"""Prepare a chibi character for Three.js and create a basic humanoid rig if needed.

Run:
    blender --background --python prepare_and_rig.py -- --input source.glb --output public/models/hsi-chibi-female.glb

This script is an automation starting point. Always inspect automatic weights and bone placement.
"""

import argparse
import math
import os
import sys

import bpy
from mathutils import Vector


def arguments():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--height", type=float, default=1.1)
    return parser.parse_args(argv)


def import_model(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".glb" or ext == ".gltf":
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=os.path.abspath(path))
    else:
        raise ValueError("Input must be .glb, .gltf, or .obj")


def mesh_objects():
    return [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]


def apply_mesh_transforms(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    if objects:
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)


def world_bounds(objects):
    points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    if not points:
        raise RuntimeError("No mesh geometry found in input")
    return Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points))), Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))


def move_feet_to_origin(objects):
    minimum, maximum = world_bounds(objects)
    height = maximum.y - minimum.y
    if height <= 1e-6:
        raise RuntimeError("Model has zero/invalid height")
    scale = 1.1 / height
    for obj in objects:
        obj.location *= scale
        obj.scale *= scale
    bpy.context.view_layer.update()
    minimum, maximum = world_bounds(objects)
    offset = Vector((-(minimum.x + maximum.x) * 0.5, -minimum.y, -(minimum.z + maximum.z) * 0.5))
    for obj in objects:
        obj.location += offset
    bpy.context.view_layer.update()


def create_basic_armature(meshes):
    """Create a conservative, centered starter rig; chibi joints need manual review."""
    arm_data = bpy.data.armatures.new("HSI_Chibi_Rig")
    arm = bpy.data.objects.new("HSI_Chibi_Rig", arm_data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    bones = {}

    def bone(name, head, tail, parent=None, connected=False):
        b = arm_data.edit_bones.new("mixamorig:" + name)
        b.head = head
        b.tail = tail
        if parent:
            b.parent = bones[parent]
            b.use_connect = connected
        bones[name] = b
        return b

    bone("Hips", (0, 0, 0), (0, 0.42, 0))
    bone("Spine", (0, 0.42, 0), (0, 0.67, 0), "Hips", True)
    bone("Spine1", (0, 0.67, 0), (0, 0.84, 0), "Spine", True)
    bone("Neck", (0, 0.84, 0), (0, 0.94, 0), "Spine1", True)
    bone("Head", (0, 0.94, 0), (0, 1.1, 0), "Neck", True)

    for side, sign in (("Left", 1), ("Right", -1)):
        shoulder = (sign * 0.12, 0.79, 0)
        elbow = (sign * 0.31, 0.73, 0)
        wrist = (sign * 0.48, 0.7, 0)
        bone(side + "Shoulder", (sign * 0.04, 0.8, 0), shoulder, "Spine1")
        bone(side + "Arm", shoulder, elbow, side + "Shoulder", True)
        bone(side + "ForeArm", elbow, wrist, side + "Arm", True)
        bone(side + "Hand", wrist, (sign * 0.54, 0.7, 0), side + "ForeArm", True)

        hip = (sign * 0.09, 0.4, 0)
        knee = (sign * 0.1, 0.2, 0)
        ankle = (sign * 0.1, 0.055, 0)
        bone(side + "UpLeg", hip, knee, "Hips")
        bone(side + "Leg", knee, ankle, side + "UpLeg", True)
        bone(side + "Foot", ankle, (sign * 0.1, 0.035, 0.12), side + "Leg", True)
        bone(side + "ToeBase", (sign * 0.1, 0.035, 0.12), (sign * 0.1, 0.035, 0.19), side + "Foot", True)

    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
        modifier = obj.modifiers.new("HSI_AutoWeights", "ARMATURE")
        modifier.object = arm
    bpy.context.view_layer.objects.active = arm
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    except RuntimeError as exc:
        raise RuntimeError("Automatic weights failed; inspect mesh topology and rig placement") from exc
    arm.select_set(False)
    return arm


def existing_armature():
    return next((obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE"), None)


def export_glb(path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(path), export_format="GLB", export_apply=True, export_animations=True)


def main():
    args = arguments()
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    import_model(args.input)
    meshes = mesh_objects()
    if not meshes:
        raise RuntimeError("Input did not contain a mesh")

    apply_mesh_transforms(meshes)
    move_feet_to_origin(meshes)

    # Existing armatures are preserved. The basic generated rig is only a fallback.
    arm = existing_armature()
    if arm is None:
        arm = create_basic_armature(meshes)

    # Validate approximate normalized height after transformations.
    minimum, maximum = world_bounds(meshes)
    actual_height = maximum.y - minimum.y
    if not 0.95 <= actual_height <= 1.25:
        raise RuntimeError("Normalized height is outside expected range: {:.3f} m".format(actual_height))

    export_glb(args.output)
    print("Exported {} (height {:.3f} m, armature {})".format(args.output, actual_height, arm.name))
    print("Validation required: inspect bone names, empty weights, chibi joint placement, and animation deformation in Blender/Three.js.")


if __name__ == "__main__":
    main()
