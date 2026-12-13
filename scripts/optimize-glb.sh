#!/usr/bin/env bash
# Shrinks a generated GLB (often 100+ MB, millions of triangles) for the web:
# weld, simplify to ~3% of the triangles, 1024 px WebP textures, meshopt compression.
# Usage: scripts/optimize-glb.sh in.glb public/models/name.glb [ratio]
# Needs: npm i -g @gltf-transform/cli (or npx). Check the result next to the original before using it.
set -euo pipefail
IN="$1"; OUT="$2"; RATIO="${3:-0.03}"
T=$(mktemp -d)
G="npx --yes @gltf-transform/cli"
$G weld "$IN" "$T/a.glb"
$G simplify "$T/a.glb" "$T/b.glb" --ratio "$RATIO" --error 0.0003
$G resize "$T/b.glb" "$T/c.glb" --width 1024 --height 1024
$G webp "$T/c.glb" "$T/d.glb" --quality 88
$G meshopt "$T/d.glb" "$OUT" --level high
rm -rf "$T"
ls -la "$OUT"
