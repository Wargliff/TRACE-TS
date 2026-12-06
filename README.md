# TRACE-TS project page

Project page for *TRACE-TS: Attribution-Grounded and Traceable Sensor-Language Reasoning for Human Activity Understanding* (NeurIPS 2026 Workshop on Foundation Models for Temporal Systems).

- Paper: https://arxiv.org/abs/2608.00200
- Code: https://github.com/SparshRastogi/TRACE-TS

Plain HTML, CSS and JavaScript, with no build step and no dependencies. Serve the folder as it is (GitHub Pages serves it from the repository root; `.nojekyll` is included).

- `index.html`: all the text.
- `static/site.css`: the look (Spectral and IBM Plex, warm white, one crimson).
- `static/site.js`: the drinking clip and its timeline, the results table (paper Table 1), the BibTeX copy button.
- `static/explainer/`: the "How it works" walkthrough of UCI-HAR test window s1974 (Anguita et al., 2013), drawn from `static/data-s1974.js` (its signals, attribution regions, the teacher's records and both traces, verbatim). `?xpt=<seconds>` holds it at a given time for review.
- `static/scrolly.js`: the drinking clip, step by step. It holds the teacher's and TRACE-TS's traces for Opportunity++ window s9025, verbatim. For each step it shows a frame from inside the 0.8 s sensor window (`static/frames/`), with a ring on the body part the step names. `?svstep=<id>` holds it on one step for review.
- `static/videos/`: the Opportunity++ drinking clip (Ciliberto et al., 2021, CC BY 4.0).
- `static/images/`: the paper's Figure 1 and the two university logos.
