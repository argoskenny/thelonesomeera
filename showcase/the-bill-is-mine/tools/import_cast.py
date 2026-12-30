"""Assemble the seven editable source rigs in an isolated Blender session.

From this demo directory, use Blender's background executable, for example

    blender -b --factory-startup --python-exit-code 1 -P tools/import_cast.py -- /tmp/banquet-cast.blend

Pass a new output path. The original GLBs and existing files are left untouched.
The banquet wardrobe, animated expressions, hands and IK are added in Three.js,
in src/cast*.js. This scene exposes the bind-pose bodies used by that code.
"""

import argparse
from pathlib import Path
import sys

import bpy
from mathutils import Vector

SOURCE = Path(__file__).resolve().parents[1] / "public" / "cast"
BODIES = (
    "female-02", "male-01", "senior-female-01", "male-02",
    "female-01", "senior-male-01", "male-03"
)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def area(name, position, energy, size, color):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.energy = energy
    lamp.color = color
    lamp.shape = "DISK"
    lamp.size = size
    obj = bpy.data.objects.new(name, lamp)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = position
    aim(obj, (0, 0, 1))


def import_rig(name, x):
    before = set(bpy.data.objects)
    status = bpy.ops.import_scene.gltf(filepath=str(SOURCE / f"{name}.glb"))
    if "FINISHED" not in status:
        raise RuntimeError(f"GLB import failed for {name}")
    added = set(bpy.data.objects) - before
    rig = next(obj for obj in added if obj.type == "ARMATURE")
    mesh = next(obj for obj in added if obj.type == "MESH" and obj.find_armature() == rig)
    if not mesh.find_armature() or "Head" not in rig.data.bones:
        raise ValueError(f"{name} missing GLB skin or head joint")

    collection = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    added = {rig, mesh}
    for obj in added:
        for current in list(obj.users_collection):
            current.objects.unlink(obj)
        collection.objects.link(obj)
        obj.name = f"{name} · {obj.type}"
        if obj.parent is None:
            obj.location.x += x
    bpy.context.view_layer.update()
    floor = min((mesh.matrix_world @ Vector(corner)).z for corner in mesh.bound_box)
    for obj in added:
        if obj.parent is None:
            obj.location.z -= floor
    rig["source"] = f"public/cast/{name}.glb"


def main(output):
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a fresh background session with --factory-startup")
    if output.suffix.lower() != ".blend" or not output.parent.is_dir():
        raise ValueError("Supply a .blend file path in an existing directory")
    if output.exists():
        raise FileExistsError(output)
    for name in BODIES:
        if not (SOURCE / f"{name}.glb").is_file():
            raise FileNotFoundError(name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "The Bill Is Mine · Rig reference"
    scene.unit_settings.system = "METRIC"
    scene.render.resolution_x = 2400
    scene.render.resolution_y = 850
    scene.render.resolution_percentage = 100
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    for i, name in enumerate(BODIES):
        import_rig(name, 1.12 * (i - 3))
    bpy.ops.mesh.primitive_plane_add(size=50, location=(0, 0, -0.002))
    floor = bpy.context.object
    floor.name = "Slate floor"
    mat = bpy.data.materials.new("Slate")
    mat.diffuse_color = (0.085, 0.062, 0.055, 1)
    floor.data.materials.append(mat)
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (0.095, 0.08, 0.07)
    area("Warm softbox", (-3, -4, 5.6), 820, 5, (1.0, 0.84, 0.69))
    area("Fill", (4, -2.8, 3.5), 460, 4, (0.83, 0.91, 1.0))
    area("Gold edge", (0, 2.8, 4.4), 900, 5, (1.0, 0.66, 0.39))
    bpy.ops.object.camera_add(location=(0, -13.5, 1.7))
    camera = bpy.context.object
    camera.data.lens = 57
    aim(camera, (0, 0, 0.94))
    scene.camera = camera
    for filename in ("credits.txt", "license.txt"):
        bpy.data.texts.new(filename).write((SOURCE / filename).read_text(encoding="utf8"))
    bpy.ops.file.pack_all()
    bpy.ops.object.select_all(action="DESELECT")
    status = bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    if "FINISHED" not in status:
        raise RuntimeError(f"Save failed for {output}")
    print(f"Saved {len(BODIES)} editable rigs and packed source maps to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    main(args.output.expanduser().absolute())
