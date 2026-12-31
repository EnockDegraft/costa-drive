# How the driver files were made

These scripts turned the CC0 MakeHuman base mesh and one front portrait into `drivers/<name>.js`.
They are kept as a record of the method, shown here with Sam's settings. The inputs (the base mesh and
the portrait) are not in the repository, so they do not run as they are.

Order: `mh.py` reads the base mesh, `lm.py` finds the face landmarks, `fit.py` shapes the head to them,
`skin.py` and `eyes.py` paint the skin, `cloth_sam.py` paints the cloth, `build.py` (with `garment.py` and
`wear_sam.py`) builds the dressed figure in Blender, `export.py` writes the game file at two detail levels,
and `face.py` adds the small portrait for the menu.
