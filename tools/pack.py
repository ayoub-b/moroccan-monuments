"""Writes the binary grids in data/raw as base64 text in public/data. Run after bake_ground and bake_city."""
import base64, json
for f in ("near", "far", "city"): json.dump(base64.b64encode(open(f"data/raw/{f}.bin", "rb").read()).decode(), open(f"public/data/{f}.json", "w"))
