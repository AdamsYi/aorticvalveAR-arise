# ARISE Score Clone

This is a static reverse clone of `https://arise-score.vercel.app/`.

Open `index.html` in a browser. No build step, package install, or server is required.

The calculator implements the recovered ARISE scoring flow:

- validates age, sex, CCI, NYHA, AoDi, LVEF, and LVESDi ranges
- computes variable points, total points with and without AVS in 3 months
- maps total points into Low, Intermediate, and High risk groups
- renders the nomogram overlay and 1-, 3-, and 5-year survival comparison table

The local `nomogram-template.min.svg` asset is used as the nomogram background.
