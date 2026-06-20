## 2026-06-20 - Task: Reverse clone ARISE Score website
### What was done
- Built a static local clone of the ARISE Score calculator with matching header, overview tabs, calculator form, validation, tooltip details, nomogram result panel, and survival comparison table.
- Recovered and implemented the original scoring formulas, risk thresholds, and 1-, 3-, and 5-year survival calculations from the deployed site assets.
- Saved the nomogram SVG locally so the clone can run without depending on the original deployment.
- Added a short usage note under `docs/`.

### Testing
- `node --check script.js`
- Served locally with `python3 -m http.server 4173`, opened `http://127.0.0.1:4173/index.html` in Playwright, and confirmed console output had `Total messages: 0 (Errors: 0, Warnings: 0)`.
- Playwright desktop sample validation with `Age=70`, `Sex=Male`, `CCI=2`, `NYHA=II`, `AoDi=30`, `LVEF=55`, `LVESDi=25` produced:
  - `Total Points`: `109` without AVS, `98` with AVS
  - `1-year survival`: `95.0%` without AVS, `97.2%` with AVS
  - `3-year survival`: `85.5%` without AVS, `91.8%` with AVS
  - `5-year survival`: `76.2%` without AVS, `86.2%` with AVS
  - `Risk group`: `High` without AVS, `Intermediate` with AVS
- Confirmed nomogram overlay rendered `22` SVG path elements after submission.
- Captured desktop and mobile screenshots at `output/playwright/arise-clone-desktop.png` and `output/playwright/arise-clone-mobile.png`.

### Notes
- `index.html`: Added the static page structure, form fields, overview tabs, result table shell, nomogram SVG host, and inline favicon.
- `styles.css`: Added responsive styling matching the source layout, cards, tabs, form controls, tooltips, table risk colors, and mobile/desktop grid behavior.
- `script.js`: Added tab behavior, form validation, ARISE score calculations, risk grouping, survival probability rendering, nomogram arrow drawing, reset handling, and mobile scroll behavior.
- `nomogram-template.min.svg`: Added the recovered original nomogram background asset used by the local clone.
- `docs/README.md`: Documented how to open the static clone and what calculator behavior is implemented.
- `output/playwright/arise-clone-desktop.png`: Desktop visual verification artifact.
- `output/playwright/arise-clone-mobile.png`: Mobile visual verification artifact.
- Rollback: delete `index.html`, `styles.css`, `script.js`, `nomogram-template.min.svg`, `docs/README.md`, `output/playwright/arise-clone-desktop.png`, `output/playwright/arise-clone-mobile.png`, and this `progress.md` entry to return to the pre-task empty workspace state.
