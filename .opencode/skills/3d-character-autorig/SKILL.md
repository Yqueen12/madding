---
name: 3d-character-autorig
description: Clean, normalize, auto-rig, and validate chibi HSI employee character models for Three.js. Use when preparing raw GLB/OBJ character assets, Blender rigging, or AFK Rig MCP workflows.
---

# HSI Chibi Character Auto-Rigging

Prepare chibi employee characters for reliable runtime use in Three.js. Preserve the recognizable HSI uniform and chibi proportions while prioritizing a clean humanoid rig, stable feet, and mobile performance.

## Three.js asset requirements

- Export as `.glb` (glTF 2.0) with textures and materials embedded. Do not deliver external texture dependencies unless explicitly requested.
- Normalize the character height to `1.0`–`1.2` meters; target `1.1` meters.
- Put the character origin/pivot midway between the feet. Both soles must touch the ground plane at `Y = 0`.
- Face `+Z` in the exported rest pose. Keep transforms applied and object scale `(1, 1, 1)`.
- Use a symmetric A-pose or T-pose and a humanoid skeleton compatible with Mixamo animation clips. Preserve standard Mixamo names such as `mixamorig:Hips`, `mixamorig:Spine`, `mixamorig:Head`, `mixamorig:LeftArm`, `mixamorig:RightArm`, `mixamorig:LeftUpLeg`, and `mixamorig:RightUpLeg` (plus their child joints).
- Keep the mesh below 15,000 triangles for browser/mobile use. Use PBR materials compatible with Three.js `MeshStandardMaterial`; pack/atlas materials where practical.
- Chibi anatomy needs special care: place shoulder, elbow, wrist, hip, knee, and ankle joints inside the short limbs, and do not force adult limb proportions onto a large head/small torso.

## Workflow

1. Inspect the source model, its orientation, material/texture references, mesh count, and whether it already contains a usable armature. Preserve source files; write new output files only to the requested destination.
2. Prefer **Blender CLI/Python** when Blender is available. Use `scripts/prepare_and_rig.py` as a starting point, not as a guarantee of production-quality auto weights. Inspect and correct the generated armature and weights in Blender.
3. In Blender, import the raw `.glb` or `.obj`; clean the mesh, apply all object transforms, orient forward toward `+Z`, scale to 1.1 m, and move the sole midpoint to `(0, 0, 0)`. Create or adapt a humanoid Meta-Rig to the actual chibi proportions. Parent with Automatic Weights (`PARENT_SET` with `ARMATURE_AUTO`), then inspect all deformations. Fix empty weights, bad influences, and excessive stretching manually.
4. If suitable clips are available, add or test `Idle` and `Walk` actions. Do not bake animations into the file unless requested; keep the rig compatible with external FBX clips.
5. **AFK Rig MCP option:** if the `afk-rig` MCP server is connected and exposes `rig_model`, call `rig_model` on the raw `.glb` with its humanoid preset and an output path under `public/models/`. Inspect the returned rig and validate before treating the result as finished. Do not assume the server or tool exists; discover it first.
6. Export the final `.glb` with embedded materials/textures. Keep final project assets in `public/models/` unless the user specifies another output directory.

## Naming and validation checklist

- Male output: `public/models/hsi-chibi-male.glb`.
- Female output: `public/models/hsi-chibi-female.glb`.
- Confirm height is approximately 1.1 m, origin is at the midpoint of the soles (`Y = 0`), and forward is `+Z`.
- Confirm the skeleton contains the expected humanoid joints and names, and that every deforming vertex has valid non-empty weights.
- Test Idle, Walk, Run, Jump, and Run Jump clips where supplied. Check head, shoulders, elbows, wrists, hips, knees, ankles, and feet for collapse, twisting, sliding, or stretching.
- Verify the exported GLB loads via Three.js `GLTFLoader`, its skinned mesh is bound to the armature, and clips can be played with `AnimationMixer`.
- Report any manual rigging still needed. Automatic weights are a first pass, not proof of a clean rig.

## Blender utility

Run from a terminal with Blender installed:

```sh
blender --background --python .opencode/skills/3d-character-autorig/scripts/prepare_and_rig.py -- --input path/to/source.glb --output public/models/hsi-chibi-female.glb
```

The utility normalizes dimensions, applies transforms, places the feet at ground level, and exports GLB. It creates only a **basic humanoid armature** when no armature exists; inspect bone placement and weights in Blender before using the model in production. For a chibi mesh, adjust joint placements manually when automatic weights deform the large head or short limbs incorrectly.
