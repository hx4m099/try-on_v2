"""Render Alexander Kurmanin's Hoodie with the same studio framing as the blazer."""
import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from render_blazer import render


def stone_cotton(size):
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
