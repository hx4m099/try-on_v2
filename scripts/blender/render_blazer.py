"""Render the catalogue blazer from Aumkar.Rane's Jacket GLB with Blender 4.3."""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def wool_surface(material, shader, size):
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    coordinates = nodes.new("ShaderNodeTexCoord")
    weave = nodes.new("ShaderNodeTexNoise")
    weave.inputs["Scale"].default_value = 900
    weave.inputs["Detail"].default_value = 2
    link(coordinates.outputs["UV"], weave.inputs["Vector"])
    tone = nodes.new("ShaderNodeValToRGB")
    tone.color_ramp.elements[0].color = (.003, .003, .004, 1)
    tone.color_ramp.elements[1].color = (.014, .014, .016, 1)
    link(weave.outputs["Fac"], tone.inputs["Fac"])
    link(tone.outputs["Color"], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .11
    bump.inputs["Distance"].default_value = size * .00018
    link(weave.outputs["Fac"], bump.inputs["Height"])
    link(bump.outputs["Normal"], shader.inputs["Normal"])
    shader.inputs["Sheen Weight"].default_value = .035


def dress_materials(size):
    for material in bpy.data.materials:
        if not material.use_nodes:
            continue
        tree = material.node_tree
        shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
        for socket in shader.inputs:
            for connection in list(socket.links):
                tree.links.remove(connection)
        # These are the source GLB's fabric pattern pieces. The remaining slots are buttons.
        is_wool = "99660" in material.name
        shader.inputs["Metallic"].default_value = 0 if is_wool else .67
        shader.inputs["Roughness"].default_value = .84 if is_wool else .34
        shader.inputs["Specular IOR Level"].default_value = .19 if is_wool else .5
        if is_wool:
            wool_surface(material, shader, size)
        else:
            shader.inputs["Base Color"].default_value = (.527, .195, .070, 1)


def studio_light(center, size, offset, power, diameter):
    bpy.ops.object.light_add(type="AREA", location=center + Vector(offset) * size)
    light = bpy.context.object
    light.data.energy = power * size ** 2
    light.data.shape = "DISK"
    light.data.size = diameter * size
    light.rotation_euler = (center - light.location).to_track_quat("-Z", "Y").to_euler()


def render(source, output):
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    scene = bpy.context.scene
    corners = [obj.matrix_world @ Vector(p) for obj in scene.objects
               if obj.type == "MESH" for p in obj.bound_box]
    low = Vector(min(p[i] for p in corners) for i in range(3))
    high = Vector(max(p[i] for p in corners) for i in range(3))
    center = (low + high) / 2
    dims = high - low
    size = max(dims)
    dress_materials(size)
    scene.world = bpy.data.worlds.new("Estudio")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (.45, .45, .45, 1)
    background.inputs["Strength"].default_value = .72
    studio_light(center, size, (-1.3, -1.7, 1.45), 130, 1.6)
    studio_light(center, size, (1.5, -.7, .35), 72, 1.55)
    studio_light(center, size, (.9, 1.3, 1.45), 150, 1.45)

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = max(dims.z * 1.12, dims.x * 1.3, dims.y * 1.3)
    camera.data.clip_start, camera.data.clip_end = size * .001, size * 20
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1920
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90
    for index in range(36):
        angle = math.tau * index / 36 + .09
        camera.location = center + size * Vector((3 * math.sin(angle), -3 * math.cos(angle), .09))
        camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(output / f"{index:02}.webp")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("glb", type=Path)
    parser.add_argument("output", type=Path)
    options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    render(options.glb.resolve(), options.output.resolve())
