# Rubik's Cube Camera Solver

A lightweight browser app that lets you:

- scan each cube face with your camera
- upload face photos if camera access is not available
- correct sticker colors manually
- generate a step-by-step solve sequence

## Run it

Because the app uses the browser camera, open it through a local web server instead of double-clicking the HTML file.

Example:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## How to use it

1. Capture faces in the order `U, R, F, D, L, B`.
2. Review the detected sticker colors.
3. Click any sticker and choose the correct color from the palette if needed.
4. Press `Solve cube`.
5. Follow the move list one step at a time.

## Current approach

- Color detection samples the center of each of the 9 sticker regions.
- Solving uses the browser-side `cubejs` library loaded from CDN.

## Notes

- Good lighting improves color detection a lot.
- Each color must appear exactly 9 times before the solver will run.
- The center sticker of each face defines that face for the solver mapping.
