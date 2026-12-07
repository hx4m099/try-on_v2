"""Render Alexander Kurmanin's Hoodie with the same studio framing as the blazer."""
import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from render_blazer import render


def remove_front_strips():
    # The imported GLB splits pattern pieces at material and UV seams.
    # Weld coincident positions virtually to identify the six applied trims.
    import bpy
    import bmesh
    objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    parents = {}
    keys = {}

    def root(point):
        parents.setdefault(point, point)
        while parents[point] != point:
            parents[point] = parents[parents[point]]
            point = parents[point]
        return point

    for obj in objects:
        points = [tuple(round(c, 5) for c in obj.matrix_world @ v.co) for v in obj.data.vertices]
        keys[obj.name] = points
        for edge in obj.data.edges:
            a, b = edge.vertices
            parents[root(points[a])] = root(points[b])
    groups = {}
    for point in parents:
        groups.setdefault(root(point), []).append(point)
    trims = set()
    for key, points in groups.items():
        width, depth, height = [max(axis)-min(axis) for axis in zip(*points)]
        if .44 < height < .51 and width < .065 and depth < .11:
            trims.add(key)
    if len(trims) != 6:
        raise ValueError(f"Expected six front trim panels in this source, found {len(trims)}")
    for obj in objects:
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        remove = [v for v in mesh.verts if root(keys[obj.name][v.index]) in trims]
        bmesh.ops.delete(mesh, geom=remove, context="VERTS")
        mesh.to_mesh(obj.data)
        mesh.free()


def stone_cotton(size):
    remove_front_strips()
    import bpy
    for material in bpy.data.materials:
        if not material.use_nodes:
            continue
        tree = material.node_tree
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        color = shader.inputs["Base Color"]
        for link in list(color.links):
            tree.links.remove(link)
        color.default_value = (.32, .29, .25, 1)
        shader.inputs["Metallic"].default_value = 0
        shader.inputs["Roughness"].default_value = .94


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("glb", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    render(args.glb.resolve(), args.output.resolve(), fabric=stone_cotton, knit=False)
