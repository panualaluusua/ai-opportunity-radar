# Video pipeline (copied from Fifteen Days)

Start from `templates/`: `animation-example.html` + `record.mjs` (HTML/SVG animation to MP4), `architecture-example.html`,
`site.mjs` / `drive.mjs` / `judgetest.mjs` (connect to a signed-in Chrome over CDP and script the product),
`edit-build-example.mjs` (cut by marks, captions, overlay), `gallery.mjs` (Devpost images).
Approach and visual system: `../reference/fifteen-days/docs/demo-script.md` (sections 1, 4, 5). Full notes on recording
(Chrome profile, language, gdigrab for terminals): `README-fifteen-days.md`.

`npm install` once (uses installed Chrome; ffmpeg on PATH). Paths and site URLs inside the templates still point to
Fifteen Days: change them when you copy a template.
