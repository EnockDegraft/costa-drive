#!/bin/sh
# Rebuilds cars.js. Needs Python 3.13 with Blender's module: pip install bpy
# Get CarConcept.glb from https://github.com/KhronosGroup/glTF-Sample-Assets (Models/CarConcept/glTF-Binary) and pass its path.
set -e
cd "$(dirname "$0")"
python simplify_car.py -- "$1" /tmp/costa-parts.pkl
python build_cars.py -- /tmp/costa-parts.pkl ../cars.js
