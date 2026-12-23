#!/bin/sh
# Shrink the exported models for the web (meshopt + quantisation).
cd "$(dirname "$0")"; G=../tools/node_modules/.bin/gltf-transform; O=${1:-../site/public/models}; mkdir -p $O
for f in grand azure horizon verde noir residence; do [ -f $f.glb ] && $G optimize $f.glb $O/$f.glb --compress meshopt --simplify false --palette false --instance false --texture-compress false --prune-attributes false 2>&1 | grep -E '→|rror'; done
$G optimize trees.glb $O/trees.glb --compress meshopt --simplify false --palette false --instance false --join false --flatten false --texture-compress false --prune-attributes false 2>&1 | grep -E '→|rror'
for f in grand azure horizon verde noir residence; do [ -f $f.json ] && cp $f.json $O/; done
