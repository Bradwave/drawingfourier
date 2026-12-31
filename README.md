# Disegnare con Fourier

An interactive tutorial (in Italian) on reproducing drawings with Fourier series: four lessons with Desmos, p5.js and the discrete Fourier transform.

Hosted at [drawingfourier.matephis.com](https://drawingfourier.matephis.com).

Plain HTML, CSS and JavaScript, nothing to build: open it with any local server.

| File | What it does |
| --- | --- |
| `assets/js/ui.js` | light and dark, icons, logos, what is kept on the device |
| `assets/js/lesson.js` | index, questions to tick off, answer and check (`<li data-fields="x =" data-answer="-3">`), copy buttons |
| `assets/js/canvas.js` | what the figures are made with: the drawing and its transform, canvases, dragging, sliders, formulas |
| `assets/js/figures.js` | the figures to play with, `<figure data-figure="disegno">`: the list is at the top of the file |
| `assets/js/ink.js` | the look of the code: weights, line numbers, guides |
| `assets/js/code.js` | code to edit and run in the page: `<figure data-code="name" data-title="…"><pre>…</pre></figure>` |
| `assets/js/view.js`, `assets/css/view.css` | phones, fingers and loading, which prints in dots what is in `data-print` (the same files are in stuff, fourier-tools and motus) |
| `assets/js/dropdown.js`, `assets/css/dropdown.css` | custom menus, ready for the first `<select>` (the same files are in fourier-tools and motus) |

Formulas use [MathJax](https://www.mathjax.org), the code to run [p5.js](https://p5js.org), both from a CDN.

The previous version is under the tag `v1.0-december25`.
