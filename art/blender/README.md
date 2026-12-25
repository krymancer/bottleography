# Building the rooms

The game ships finished files in `assets/world/`. You only need this folder to change them.

Everything is scripted for Blender 5.3 with Cycles on an OptiX GPU (4 GB is enough). `actors.py` also needs the [MPFB](https://static.makehumancommunity.org/mpfb.html) extension.

| Variable | Points at |
|---|---|
| `BOTTLE_PH` | Poly Haven downloads: `models/<name>/<name>.gltf` and `tex/<name>_{d,n,r}.jpg` |
| `BOTTLE_MH` | MakeHuman system assets (`clothes/`, `hair/`, skins) |
| `BOTTLE_OUT` | scratch folder for EXRs, GLBs and previews |
| `BOTTLE_GAME` | `assets/world` in this repository |

```sh
blender -b --python art/blender/bar.py -- preview     # quick look
blender -b --python art/blender/bar.py -- bake        # one EXR per light switch
blender -b --python art/blender/encode.py -- bar 2048 # EXR -> WebP + lightmaps.json
blender -b --python art/blender/bar.py -- export      # GLB
npx @gltf-transform/cli meshopt $BOTTLE_OUT/bar.glb assets/world/bar.glb
```

- `street.py`, `study.py`, `bar.py`: the rooms. The lightmap layout is generated on both `bake` and `export`, so run both after any change to geometry.
- `actors.py -- stranger|writer|desk|standing|barkeep`: people, exported with their movement as morph targets.
- `visions.py -- fire|lock|river a|b|za|zb [width] [samples]`: Bellwether, twice each, and how near things are. The two depth passes go into the red and green channels of `vision_<id>_z.webp`:

  ```sh
  magick vision_fire_za.png vision_fire_zb.png \( -size 576x324 xc:black \) -set colorspace sRGB -channel R -separate +channel -combine -blur 0x1.2 -quality 90 vision_fire_z.webp
  ```
- `neon.py`: single-stroke lettering for the signs. `lib.py`: shared helpers.

Coordinates in the scripts are the game's: metres, Y up, +Z toward the street camera.

## Credits

Models and textures from [Poly Haven](https://polyhaven.com) (CC0). Bodies, skins and clothes from [MakeHuman](http://www.makehumancommunity.org) through MPFB (CC0).
