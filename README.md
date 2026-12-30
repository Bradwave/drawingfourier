# Disegnare con Fourier

An interactive tutorial (in Italian) on reproducing drawings with Fourier series: four lessons with Desmos, p5.js and the discrete Fourier transform.

Hosted at [drawingfourier.matephis.com](https://drawingfourier.matephis.com).

Plain HTML, CSS and JavaScript, nothing to build: open it with any local server.

| File | What it does |
| --- | --- |
| `assets/js/ui.js` | light and dark, icons, logos, what is kept on the device |
| `assets/js/lesson.js` | index, questions to tick off, copy buttons |
| `assets/js/figures.js` | the figures to play with: `<figure data-figure="disegno">`, also `moto`, `spirografo`, `confronto`, `baricentro` |
| `assets/js/code.js` | code to edit and run in the page: `<figure data-code="name" data-title="…"><pre>…</pre></figure>` |
| `assets/js/dropdown.js`, `assets/css/dropdown.css` | custom menus, ready for the first `<select>` (the same files are in fourier-tools and motus) |

Formulas use [MathJax](https://www.mathjax.org), the code [highlight.js](https://highlightjs.org) and [p5.js](https://p5js.org), all from a CDN.

The previous version is under the tag `v1.0-december25`.
