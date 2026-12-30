// The figures to play with. Each <figure data-figure="name"> is filled by figures[name]:
//   disegno      draw a line, and rotating points draw it again
//   confronto    the same drawing, with N joined points and with N rotating points
//   moto         move a point in the plane, and see x and y against time
//   prova        type x(t) and y(t), and see the drawing; with data-target, over a drawing to match
//   spirografo   points rotating around points, with a slider for each number
//   sfida        the same, with a drawing to match
//   tela         the coordinates of a p5.js canvas
//   vettore      a JavaScript array, to push and pop
//   baricentro   how the DFT finds one coefficient

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const TURN = 2 * Math.PI;

// ---------- The drawing: a closed line, the same in every figure and in every lesson ----------

const SAMPLES = 256;    // points kept of a drawing, evenly spaced, with x and y from -1 to 1
const MOUNTAIN = [[-1, -0.5], [-0.62, 0.05], [-0.5, -0.05], [-0.12, 0.66], [0.02, 0.36], [0.13, 0.47], [0.44, -0.04], [0.56, 0.1], [1, -0.5]];

let drawing, terms;

function setDrawing(points, keep = true) {
    drawing = resample(points, SAMPLES);
    terms = dft(drawing);
    if (keep) store.set('disegno', points === MOUNTAIN ? null : drawing.map(p => p.map(c => +c.toFixed(3))));
    document.dispatchEvent(new Event('drawing'));
}

// The same closed line, with n points at the same distance from one another
function resample(points, n) {
    const closed = [...points, points[0]];
    const lengths = closed.map((p, i) => i ? Math.hypot(p[0] - closed[i - 1][0], p[1] - closed[i - 1][1]) : 0);
    const step = lengths.reduce((a, b) => a + b, 0) / n;
    const result = [];
    let i = 1, before = 0;
    for (let k = 0; k < n; k++) {
        while (i < closed.length - 1 && before + lengths[i] < k * step) before += lengths[i++];
        const r = lengths[i] ? Math.min(1, (k * step - before) / lengths[i]) : 0;
        result.push([0, 1].map(c => closed[i - 1][c] + r * (closed[i][c] - closed[i - 1][c])));
    }
    return result;
}

// Discrete Fourier transform, as in part 4: a rotating point { v, R, phi } for each speed, the slowest first
function dft(points) {
    const N = points.length, list = [];
    for (let f = 0; f < N; f++) {
        let re = 0, im = 0;
        points.forEach(([x, y], m) => {
            const a = -TURN * m * f / N, cos = Math.cos(a), sin = Math.sin(a);
            re += (x * cos - y * sin) / N;
            im += (x * sin + y * cos) / N;
        });
        list.push({ v: f <= N / 2 ? f : f - N, R: Math.hypot(re, im), phi: Math.atan2(im, re) });
    }
    return list.sort((a, b) => Math.abs(a.v) - Math.abs(b.v) || b.v - a.v);
}

// Where the chain of rotating points is at time t: one place for each point of the chain
function chain(list, t) {
    let x = 0, y = 0;
    return list.map(({ v, R, phi }) => [x += R * Math.cos(v * t + phi), y += R * Math.sin(v * t + phi)]);
}

function trace(list, steps = 600) {
    return Array.from({ length: steps + 1 }, (_, i) => chain(list, TURN * i / steps).at(-1));
}

// ---------- Drawing on a canvas ----------

// A canvas as wide as the figure. `ratio` is height / width; draw(ctx, w, h) runs only while it is on screen,
// at every frame if it is moving, otherwise when something changes
function sheet(canvas, ratio, draw) {
    const self = { canvas, moving: false, w: 0, h: 0 };
    let seen = false, waiting = false;

    self.redraw = () => {
        if (waiting || !seen) return;
        waiting = true;
        requestAnimationFrame(() => {
            waiting = false;
            if (!self.w || !seen) return;
            const ctx = canvas.getContext('2d'), scale = canvas.width / self.w;
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            ctx.clearRect(0, 0, self.w, self.h);
            draw(ctx, self.w, self.h);
            if (self.moving) self.redraw();
        });
    };
    new ResizeObserver(() => {
        const w = canvas.clientWidth;
        if (!w || w === self.w) return;
        self.w = w;
        self.h = Math.round(w * (typeof ratio === 'function' ? ratio(w) : ratio));
        canvas.style.height = self.h + 'px';
        canvas.width = w * (devicePixelRatio || 1);
        canvas.height = self.h * (devicePixelRatio || 1);
        self.redraw();
    }).observe(canvas);
    new IntersectionObserver(entries => {
        seen = entries.at(-1).isIntersecting;
        self.redraw();
    }).observe(canvas);
    document.addEventListener('themechange', self.redraw);
    return self;
}

function path(ctx, points, colour, width = 1.5, close = false) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p[0], p[1]);
    if (close) ctx.closePath();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke();
}

function dot(ctx, [x, y], r, colour) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
    ctx.fillStyle = colour;
    ctx.fill();
}

function ring(ctx, [x, y], r, colour) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.stroke();
}

// The circles, the arms and the points of a chain, on the screen
function drawChain(ctx, places, radii, size) {
    places.forEach((p, i) => {
        if (!i) return;
        const r = radii[i] * size;
        if (r > 1.5) ring(ctx, places[i - 1], r, fade(C.muted, 0.35));
    });
    path(ctx, places, C.ink, 1.2);
    places.forEach((p, i) => { if (i && radii[i] * size > 3) dot(ctx, places[i - 1], 1.8, C.ink); });
    dot(ctx, places.at(-1), 4.5, C.accent);
}

function axes(ctx, w, h, x, y) {
    path(ctx, [[0, y], [w, y]], C.border, 1);
    path(ctx, [[x, 0], [x, h]], C.border, 1);
}

// Time that can be stopped. `period` is how long a full turn takes, in seconds
function clock(sheets, button, period) {
    let last = 0;
    const self = {
        t: 0,
        tick() {
            const now = performance.now();
            if (self.on) self.t += Math.min(0.1, (now - last) / 1000) * TURN / period;
            last = now;
        },
        play(on) {
            self.on = on;
            last = performance.now();
            for (const s of sheets) { s.moving = on; s.redraw(); }
            button.innerHTML = icon(on ? 'pause' : 'play');
            button.title = on ? 'Ferma' : 'Avvia';
            button.setAttribute('aria-label', button.title);
        }
    };
    button.addEventListener('click', () => self.play(!self.on));
    return self;
}

// Where the pointer is, in pixels of the canvas; moves outside are kept on the edge
function pointer(e, s) {
    const box = s.canvas.getBoundingClientRect();
    return [Math.max(0, Math.min(s.w, e.clientX - box.left)), Math.max(0, Math.min(s.h, e.clientY - box.top))];
}

function head(title, buttons = '') {
    return `<div class="box-head"><h3>${title}</h3><span class="kind"></span>${buttons}</div>`;
}

// For each rotating point of the list, a slider for each of its numbers
const LIMITS = { R: [0, 5, 0.1], v: [-9, 9, 1], phi: [0, 360, 15] };
function pointSliders(box, list, changed, limits = LIMITS) {
    const show = (name, value) => name === 'R' ? value.toFixed(1) : name === 'v' ? minus(value) : Math.round(value * 360 / TURN) + '°';
    box.innerHTML = list.map((p, i) => '<i></i>' + Object.entries(limits).map(([name, [min, max, step]]) =>
        `<label><span>${name === 'phi' ? 'φ' : name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${name === 'phi' ? Math.round(p.phi * 360 / TURN) : p[name]}" data-point="${i}" data-name="${name}"><span class="val">${show(name, p[name])}</span></label>`).join('')).join('');
    box.oninput = e => {
        const { point, name } = e.target.dataset;
        const value = name === 'phi' ? e.target.value * TURN / 360 : +e.target.value;
        list[point][name] = value;
        e.target.nextElementSibling.textContent = show(name, value);
        changed();
    };
}

const minus = text => String(text).replace('-', '−');

// Two drawings are the same when no point of one is far from the other, however they are run through
function same(a, b, far) {
    const near = (from, to) => from.every(([x, y]) => to.some(([u, v]) => Math.abs(x - u) < far && Math.abs(y - v) < far));
    return near(a, b) && near(b, a);
}

// A formula in t, as one writes it: 2t + 1, 3cos(-2t), t^2, 1,5 sin(t)/2. Gives a function, or null
function formula(text) {
    const words = text.toLowerCase().replace(/(\d),(\d)/g, '$1.$2').replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/²/g, '^2').replace(/π/g, 'pi').replace(/\bsen\b/g, 'sin')
        .match(/\d+\.?\d*|\.\d+|sin|cos|tan|sqrt|abs|pi|t|\S/g) || [];
    const CALLS = ['sin', 'cos', 'tan', 'sqrt', 'abs'];
    let i = 0;
    const take = word => words[i] === word && ++i;
    const fail = () => { throw new SyntaxError(text); };

    function sum() {
        let left = product();
        for (;;) {
            const a = left;
            if (take('+')) { const b = product(); left = t => a(t) + b(t); }
            else if (take('-')) { const b = product(); left = t => a(t) - b(t); }
            else return left;
        }
    }
    function product() {
        let left = signed();
        for (;;) {
            const a = left;
            if (take('*')) { const b = signed(); left = t => a(t) * b(t); }
            else if (take('/')) { const b = signed(); left = t => a(t) / b(t); }
            else if (i < words.length && !'+-)^'.includes(words[i])) { const b = power(); left = t => a(t) * b(t); } // 2t, 3cos(t)
            else return left;
        }
    }
    function signed() {
        if (take('-')) { const a = signed(); return t => -a(t); }
        take('+');
        return power();
    }
    function power() {
        const a = value();
        if (!take('^')) return a;
        const b = signed();
        return t => a(t) ** b(t);
    }
    function value() {
        const word = words[i++];
        if (word === 't') return t => t;
        if (word === 'pi') return () => Math.PI;
        if (word === '(') { const a = sum(); return take(')') ? a : fail(); }
        if (CALLS.includes(word)) {
            if (words[i] !== '(') fail();
            const a = value();
            return t => Math[word](a(t));
        }
        return /^[\d.]/.test(word) ? () => +word : fail();
    }
    try {
        const result = sum();
        return i === words.length ? result : null;
    } catch {
        return null;
    }
}

const PLAY = '<button type="button" class="icon-btn play"></button>';

const figures = {
    disegno(figure) {
        figure.innerHTML = head(figure.dataset.title || 'Disegnate una linea chiusa', PLAY +
            `<button type="button" class="icon-btn again" title="Torna alla montagna" aria-label="Torna alla montagna">${icon('again')}</button>`) +
            `<canvas class="pad" aria-label="Foglio su cui disegnare"></canvas>
            <div class="controls"><label class="row"><span>Punti rotanti</span><input type="range" min="1" max="100"><span class="val"></span></label></div>`;
        const slider = figure.querySelector('input'), says = figure.querySelector('.kind');
        let stroke = null, used, line, count = 10;

        // The slider goes slowly at the beginning, where every point changes the drawing
        const fromSlider = s => Math.round(1 + 127 * ((s - 1) / 99) ** 2);
        const toSlider = n => 1 + 99 * Math.sqrt((n - 1) / 127);

        const size = () => Math.min(s.w / 2.3, s.h / 1.7);
        const place = ([x, y]) => [s.w / 2 + x * size(), s.h * 0.54 - y * size()];

        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.8 : 0.5, (ctx, w) => {
            if (stroke) {
                path(ctx, stroke, C.accent, 2.5);
                if (stroke.length > 2) path(ctx, [stroke.at(-1), stroke[0]], fade(C.accent, 0.4), 1);
                return;
            }
            time.tick();
            path(ctx, drawing.map(place), C.thumb, 1, true);
            const t = time.t % TURN, until = Math.floor(t / TURN * (line.length - 1));
            const places = chain(used, t).map(place);
            path(ctx, line.map(place), fade(C.accent, calm.matches ? 1 : 0.3), 2);
            path(ctx, [...line.slice(0, until + 1).map(place), places.at(-1)], C.accent, 2.5);
            drawChain(ctx, places, used.map(p => p.R), size());
        });
        const time = clock([s], figure.querySelector('.play'), 10);

        const update = () => {
            used = terms.slice(0, count + 1); // the first one stands still: it is the centre
            line = trace(used);
            slider.value = toSlider(count);
            figure.querySelector('.val').textContent = count;
            s.redraw();
        };
        slider.addEventListener('input', () => { count = fromSlider(+slider.value); update(); });
        document.addEventListener('drawing', () => { time.t = 0; update(); });
        figure.querySelector('.again').addEventListener('click', () => setDrawing(MOUNTAIN));

        let mark = null;
        s.canvas.addEventListener('pointerdown', e => {
            if (stroke) return;
            e.preventDefault();
            s.canvas.setPointerCapture(e.pointerId);
            mark = e.pointerId;
            stroke = [pointer(e, s)];
            says.textContent = '';
            s.redraw();
        });
        s.canvas.addEventListener('pointermove', e => {
            if (e.pointerId !== mark) return;
            const moves = e.getCoalescedEvents?.() || [];
            for (const move of moves.length ? moves : [e]) {
                const p = pointer(move, s), last = stroke.at(-1);
                if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) stroke.push(p);
            }
            s.redraw();
        });
        for (const type of ['pointerup', 'pointercancel']) {
            s.canvas.addEventListener(type, e => {
                if (e.pointerId !== mark) return;
                mark = null;
                const points = stroke.map(([x, y]) => [(x - s.w / 2) / size(), (s.h * 0.54 - y) / size()]);
                const long = points.length > 8;
                stroke = null;
                if (long) setDrawing(points);
                else says.textContent = 'Tenete premuto e disegnate';
                s.redraw();
            });
        }
        update();
        time.play(!calm.matches);
    },

    confronto(figure) {
        figure.innerHTML = head('Punti congiunti, punti rotanti') +
            `<div class="pair"><div><canvas></canvas><small></small></div><div><canvas></canvas><small></small></div></div>
            <div class="controls"><label class="row"><span>Numero di punti</span><input type="range" min="3" max="60" value="12"><span class="val"></span></label></div>
            <figcaption>Il disegno è quello della prima figura: potete cambiarlo.</figcaption>`;
        const slider = figure.querySelector('input'), notes = figure.querySelectorAll('small');
        const draw = (line, dots) => (ctx, w, h) => {
            const size = w / 2.3, place = ([x, y]) => [w / 2 + x * size, h * 0.54 - y * size];
            path(ctx, drawing.map(place), C.thumb, 1, true);
            path(ctx, line().map(place), C.accent, 2, true);
            if (dots) for (const p of line()) dot(ctx, place(p), 2.5, C.accent);
        };
        const n = () => +slider.value;
        const [left, right] = figure.querySelectorAll('canvas');
        const sheets = [
            sheet(left, 0.8, draw(() => Array.from({ length: n() }, (_, i) => drawing[Math.round(i * SAMPLES / n()) % SAMPLES]), true)),
            sheet(right, 0.8, draw(() => trace(terms.slice(0, n()))))
        ];
        const update = () => {
            figure.querySelector('.val').textContent = n();
            notes[0].textContent = `${n()} punti, congiunti`;
            notes[1].textContent = `${n()} coefficienti`;
            for (const s of sheets) s.redraw();
        };
        slider.addEventListener('input', update);
        document.addEventListener('drawing', update);
        update();
    },

    moto(figure) {
        const LONGEST = 20; // seconds
        figure.innerHTML = head('Muovete il punto', PLAY) +
            '<div class="pair"><canvas class="pad" aria-label="Piano in cui muovere il punto"></canvas><canvas aria-label="Grafici x-t e y-t"></canvas></div>';
        const [left, right] = figure.querySelectorAll('canvas');
        const says = figure.querySelector('.kind');
        let points = [], here = [0, 0], held = null, started = 0, playing = 0, on = false;
        const button = figure.querySelector('.play');

        const unit = () => plane.w / 11;
        const place = p => [plane.w / 2 + p[0] * unit(), plane.h / 2 - p[1] * unit()];
        const length = () => points.length ? points.at(-1)[2] : 0;
        const now = () => held !== null ? length() : playing;

        const step = () => {
            const t = performance.now() / 1000;
            if (held !== null) {
                if (t - started > LONGEST) release();
                else points.push([...here, t - started]);
            } else if (on) {
                playing = length() ? (t - started) % length() : 0;
                here = (points.find(p => p[2] >= playing) || here).slice(0, 2);
            }
            says.textContent = points.length ? `t = ${now().toFixed(1)} s` : '';
        };

        const plane = sheet(left, 1, (ctx, w, h) => {
            step();
            for (let i = -5; i <= 5; i++) {
                path(ctx, [place([i, -5.5]), place([i, 5.5])], C.border, 1);
                path(ctx, [place([-5.5, i]), place([5.5, i])], C.border, 1);
            }
            path(ctx, [place([-5.5, 0]), place([5.5, 0])], C.muted, 1);
            path(ctx, [place([0, -5.5]), place([0, 5.5])], C.muted, 1);
            ctx.font = '11px "Space Mono", monospace';
            ctx.fillStyle = C.muted;
            ctx.fillText('x', w - 14, h / 2 - 7);
            ctx.fillText('y', w / 2 + 7, 13);
            if (points.length) path(ctx, points.map(place), fade(C.ink, 0.5), 1.5);
            dot(ctx, place(here), 9, C.accent);
        });

        const plots = sheet(right, 1, (ctx, w, h) => {
            const from = 24, end = Math.max(5, length());
            ctx.font = '11px "Space Mono", monospace';
            ['x', 'y'].forEach((name, c) => {
                const middle = h * (0.25 + 0.5 * c), high = h * 0.2 / 5;
                const at = p => [from + p[2] / end * (w - from - 8), middle - p[c] * high];
                if (c) path(ctx, [[0, h / 2], [w, h / 2]], C.border, 1);
                path(ctx, [[from, middle], [w - 8, middle]], C.muted, 1);
                path(ctx, [[from, middle - 5.5 * high], [from, middle + 5.5 * high]], C.muted, 1);
                ctx.fillStyle = C.muted;
                ctx.fillText(name, 9, middle - 5 * high + 4);
                ctx.fillText('t', w - 14, middle + 14);
                if (!points.length) return;
                path(ctx, points.map(at), C.accent, 2);
                dot(ctx, at([...here, now()]), 4, C.accent);
            });
        });

        const play = yes => {
            on = yes;
            started = performance.now() / 1000 - playing;
            plane.moving = plots.moving = on || held !== null;
            plane.redraw();
            plots.redraw();
            button.hidden = held !== null || !points.length;
            button.innerHTML = icon(on ? 'pause' : 'play');
            button.title = on ? 'Ferma' : 'Avvia';
            button.setAttribute('aria-label', button.title);
        };
        const release = () => { held = null; playing = 0; play(points.length > 1); };
        const move = e => {
            const [x, y] = pointer(e, plane);
            here = [(x - plane.w / 2) / unit(), (plane.h / 2 - y) / unit()];
        };
        left.addEventListener('pointerdown', e => {
            e.preventDefault();
            left.setPointerCapture(e.pointerId);
            move(e);
            points = [];
            held = e.pointerId;
            playing = 0;
            play(false);
            started = performance.now() / 1000;
        });
        left.addEventListener('pointermove', e => { if (e.pointerId === held) move(e); });
        for (const type of ['pointerup', 'pointercancel']) left.addEventListener(type, e => { if (e.pointerId === held) release(); });
        button.addEventListener('click', () => play(!on));
        play(false);
    },

    spirografo(figure) {
        const MOST = 6;
        let list = [{ v: 1, R: 3, phi: 0 }, { v: 6, R: 1.5, phi: 0 }];
        figure.innerHTML = head('Spirografo', '<button type="button" class="btn head-btn chance">A caso</button>' + PLAY) +
            `<canvas></canvas><div class="controls"><div class="points"></div></div>
            <div class="controls buttons"><button type="button" class="btn less">Togli un punto</button><button type="button" class="btn more">Aggiungi un punto</button></div>`;
        const rows = figure.querySelector('.points'), less = figure.querySelector('.less'), more = figure.querySelector('.more');
        let line;

        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.9 : 0.6, (ctx, w, h) => {
            time.tick();
            const size = Math.min(w, h) / 2.15 / Math.max(1, list.reduce((sum, p) => sum + p.R, 0));
            const place = ([x, y]) => [w / 2 + x * size, h / 2 - y * size];
            axes(ctx, w, h, w / 2, h / 2);
            const t = time.t % TURN, until = Math.floor(t / TURN * (line.length - 1));
            const places = [[0, 0], ...chain(list, t)].map(place);
            path(ctx, line.map(place), fade(C.accent, 0.3), 1.5);
            path(ctx, [...line.slice(0, until + 1).map(place), places.at(-1)], C.accent, 2);
            drawChain(ctx, places, [0, ...list.map(p => p.R)], size);
        });
        const time = clock([s], figure.querySelector('.play'), 12);

        const update = () => { line = trace(list, 1440); s.redraw(); };
        const build = () => {
            pointSliders(rows, list, update);
            less.disabled = list.length < 2;
            more.disabled = list.length >= MOST;
            update();
        };
        const chance = i => ({ v: Math.round(Math.random() * 18 - 9) || 1, R: +(4 / (i + 1) * (0.5 + Math.random() / 2)).toFixed(1), phi: Math.floor(Math.random() * 24) * TURN / 24 });
        less.addEventListener('click', () => { list.pop(); build(); });
        more.addEventListener('click', () => { list.push(chance(list.length)); build(); });
        figure.querySelector('.chance').addEventListener('click', () => { list = list.map((p, i) => chance(i)); build(); });
        build();
        time.play(!calm.matches);
    },

    prova(figure) {
        // What to match: a drawing, and how many units there are from the top and the bottom of the plane to the x-axis
        const TARGETS = {
            segmento: { line: Array.from({ length: 141 }, (_, i) => [-3 + i / 20, -9 + i / 10]), up: 6.6, down: 10.6 },
            nessuno: { line: null, up: 4.4, down: 4.4 }
        };
        const { line: target, up, down } = TARGETS[figure.dataset.target || 'nessuno'];
        const field = (name, label, value = '') => `<label><span>${label}</span><input type="text" data-name="${name}" value="${value}" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`;
        figure.innerHTML = head(figure.dataset.title, PLAY) + `<canvas class="pad" aria-label="Piano cartesiano"></canvas>
            <div class="controls fields">${field('x', 'x(t) =')}${field('y', 'y(t) =')}${field('from', 'da t =', target ? '-2' : '0')}${field('to', 'a t =', target ? '2' : '2π')}</div>`;
        const says = figure.querySelector('.kind'), button = figure.querySelector('.play'), inputs = figure.querySelectorAll('.fields input');
        let line = null, found = false, here = null, f = {};

        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 1.1 : 0.62, (ctx, w, h) => {
            time.tick();
            const unit = h / (up + down), place = ([x, y]) => [w / 2 + x * unit, (up - y) * unit], wide = Math.ceil(w / 2 / unit);
            ctx.font = '11px "Space Mono", monospace';
            ctx.fillStyle = C.muted;
            for (let i = -wide; i <= wide; i++) path(ctx, [place([i, up]), place([i, -down])], i ? C.border : C.muted, 1);
            for (let i = Math.ceil(-down); i < up; i++) path(ctx, [place([-wide, i]), place([wide, i])], i ? C.border : C.muted, 1);
            const every = unit < 30 ? 2 : 1;
            for (let i = 1 - wide; i < wide; i++) if (i && i % every === 0 && Math.abs(i) * unit < w / 2 - 16) ctx.fillText(minus(i), place([i, 0])[0] - 4, place([0, 0])[1] + 14);
            for (let i = Math.ceil(-down); i < up; i++) if (i && i % every === 0) ctx.fillText(minus(i), place([0, 0])[0] + 6, place([0, i])[1] + 4);
            if (target) {
                path(ctx, target.map(place), C.ink, 2);
                for (const end of [target[0], target.at(-1)]) dot(ctx, place(end), 3.5, C.ink);
            }
            if (line) {
                path(ctx, line.map(place), C.accent, found ? 4 : 2.5);
                const t = f.from + (time.t % TURN) / TURN * (f.to - f.from);
                dot(ctx, place([f.x(t), f.y(t)]), 5.5, C.accent);
            }
            if (here) {
                const p = [w / 2 + here[0] * unit, (up - here[1]) * unit];
                path(ctx, [[p[0], place([0, 0])[1]], p, [place([0, 0])[0], p[1]]], fade(C.muted, 0.7), 1);
                dot(ctx, p, 3, C.muted);
            }
        });
        const time = clock([s], button, 5);

        const update = () => {
            for (const input of inputs) {
                const { name } = input.dataset, read = formula(input.value);
                f[name] = name === 'from' || name === 'to' ? read?.(NaN) : read;
                input.classList.toggle('wrong', !!input.value.trim() && !(name === 'from' || name === 'to' ? Number.isFinite(f[name]) : read));
            }
            line = f.x && f.y && Number.isFinite(f.from) && Number.isFinite(f.to)
                ? Array.from({ length: 401 }, (_, i) => f.from + i / 400 * (f.to - f.from)).map(t => [f.x(t), f.y(t)]) : null;
            if (line?.some(p => !p.every(Number.isFinite))) line = null;
            found = !!target && !!line && same(line, target, 0.13);
            button.hidden = !line;
            tell();
            time.play(!!line && !calm.matches);
        };
        const tell = () => {
            says.innerHTML = here ? `(${here.map(c => minus(c).replace('.', ',')).join('; ')})` : found ? '<i>Coincide con il disegno</i>' : '';
        };
        figure.querySelector('.fields').addEventListener('input', update);

        // The coordinates under the pointer, to the nearest half
        const read = e => {
            const [x, y] = pointer(e, s), unit = s.h / (up + down);
            here = [(x - s.w / 2) / unit, up - y / unit].map(c => Math.round(c * 2) / 2 + 0);
            tell();
            s.redraw();
        };
        const leave = () => { here = null; tell(); s.redraw(); };
        s.canvas.addEventListener('pointerdown', read);
        s.canvas.addEventListener('pointermove', read);
        for (const type of ['pointerleave', 'pointercancel']) s.canvas.addEventListener(type, leave);
        update();
    },

    sfida(figure) {
        // R, v and φ (in degrees) of each point. Any other way to the same drawing is as good
        const LEVELS = [
            [[3, 1, 0], [1, -1, 0]],
            [[2, 1, 0], [2, 2, 0]],
            [[3, 1, 0], [1.5, -2, 0]],
            [[2, 2, 0], [2, -3, 90]],
            [[3, 1, 0], [1, 7, 180]],
            [[2.5, 1, 0], [1.5, -4, 0], [0.5, 6, 0]]
        ].map(level => level.map(([R, v, phi]) => ({ R, v, phi: phi * TURN / 360 })));
        figure.innerHTML = head('Ritrovate il disegno', '<button type="button" class="btn head-btn onward" hidden>Avanti</button>') +
            '<canvas></canvas><div class="controls"><div class="points"></div></div>';
        const says = figure.querySelector('.kind'), onward = figure.querySelector('.onward');
        let level = Math.min(store.get('sfida') || 0, LEVELS.length - 1), list, line, target, found;

        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.9 : 0.6, (ctx, w, h) => {
            const size = Math.min(w, h) / 2.15 / 5, place = ([x, y]) => [w / 2 + x * size, h / 2 - y * size];
            axes(ctx, w, h, w / 2, h / 2);
            path(ctx, target.map(place), found ? C.accent : C.thumb, found ? 5 : 3);
            path(ctx, line.map(place), found ? C.bg : C.accent, 1.8);
        });
        const update = () => {
            line = trace(list, 720);
            found = same(line, target, 0.12);
            says.innerHTML = found ? '<i>Trovato!</i>' : `${level + 1} di ${LEVELS.length}`;
            onward.hidden = !found;
            onward.textContent = level < LEVELS.length - 1 ? 'Avanti' : 'Da capo';
            s.redraw();
        };
        const start = () => {
            target = trace(LEVELS[level], 720);
            list = LEVELS[level].map((p, i) => ({ R: i ? 1 : 2, v: 1, phi: 0 }));
            pointSliders(figure.querySelector('.points'), list, update, { ...LIMITS, R: [0, 5, 0.5], phi: [0, 360, 45] });
            update();
        };
        onward.addEventListener('click', () => {
            level = (level + 1) % LEVELS.length;
            store.set('sfida', level);
            start();
        });
        start();
    },

    tela(figure) {
        const W = 500, H = 300;
        figure.innerHTML = head('Le coordinate della tela') + '<canvas class="pad" aria-label="Tela di 500 per 300 pixel"></canvas><figcaption>Una tela creata con <code>createCanvas(500, 300)</code>. Muovete il puntatore: che cosa c’è di diverso dal piano cartesiano?</figcaption>';
        const says = figure.querySelector('.kind');
        let here = [180, 110];
        const EDGE = 26, scale = () => (s.w - 2 * EDGE) / W;
        const s = sheet(figure.querySelector('canvas'), w => ((w - 2 * EDGE) * H / W + 2 * EDGE) / w, ctx => {
            const place = ([x, y]) => [EDGE + x * scale(), EDGE + y * scale()], [x, y] = here;
            for (let i = 0; i <= W; i += 50) path(ctx, [place([i, 0]), place([i, H])], C.border, 1);
            for (let i = 0; i <= H; i += 50) path(ctx, [place([0, i]), place([W, i])], C.border, 1);
            path(ctx, [[0, 0], [W, 0], [W, H], [0, H]].map(place), C.muted, 1, true);
            path(ctx, [place([x, 0]), place(here), place([0, y])], C.accent, 1.5);
            dot(ctx, place(here), 6, C.accent);
            ctx.font = '11px "Space Mono", monospace';
            ctx.fillStyle = C.accent;
            const [px, py] = place(here);
            ctx.textAlign = 'center';
            ctx.fillText(x, px, EDGE - 8);
            ctx.textAlign = 'right';
            ctx.fillText(y, EDGE - 4, py + 4);
            ctx.textAlign = 'left';
            says.textContent = `x = ${x}, y = ${y}`;
        });
        const move = e => {
            const [x, y] = pointer(e, s);
            here = [[x, W], [y, H]].map(([c, most]) => Math.round(Math.max(0, Math.min(most, (c - EDGE) / scale()))));
            s.redraw();
        };
        s.canvas.addEventListener('pointerdown', move);
        s.canvas.addEventListener('pointermove', move);
    },

    vettore(figure) {
        const FIRST = [1, 1, 2, 3, 5, 8], MOST = 10;
        let v = [...FIRST];
        figure.innerHTML = head('Un vettore', `<button type="button" class="icon-btn again" title="Torna all’inizio" aria-label="Torna all’inizio">${icon('again')}</button>`) +
            `<div class="cells" aria-live="polite"></div>
            <div class="controls buttons">${['unshift', 'shift', 'push', 'pop'].map(name => `<button type="button" class="btn" data-does="${name}">${name}</button>`).join('')}</div>
            <pre class="console"></pre>`;
        const cells = figure.querySelector('.cells'), output = figure.querySelector('.console');
        const show = (code, fresh = -1) => {
            cells.innerHTML = v.map((n, i) => `<button type="button" data-i="${i}"${i === fresh ? ' class="fresh"' : ''}><b>${n}</b><small>${i}</small></button>`).join('');
            for (const button of figure.querySelectorAll('[data-does]')) button.disabled = ['push', 'unshift'].includes(button.dataset.does) ? v.length >= MOST : !v.length;
            output.textContent = `${code}\n// v.length vale ${v.length}`;
        };
        figure.addEventListener('click', e => {
            const button = e.target.closest('button');
            if (!button) return;
            const { does, i } = button.dataset;
            if (i) {
                output.textContent = `console.log(v[${i}]);\n// ${v[i]}`;
            } else if (does === 'push' || does === 'unshift') {
                const n = Math.floor(Math.random() * 20);
                v[does](n);
                show(`v.${does}(${n});`, does === 'push' ? v.length - 1 : 0);
            } else if (does) {
                v[does]();
                show(`v.${does}();`);
            } else {
                v = [...FIRST];
                show(`v = [${v.join(', ')}];`);
            }
        });
        show(`let v = [${v.join(', ')}];`);
    },

    baricentro(figure) {
        figure.innerHTML = head('Come si trova un coefficiente') +
            `<div class="pair"><div><canvas></canvas><small>Il disegno</small></div><div><canvas></canvas><small></small></div></div>
            <div class="controls"><label class="row"><span>v</span><input type="range" min="-12" max="12" value="0"><span class="val"></span></label></div>
            <figcaption>A destra, ogni punto del disegno è fatto ruotare all’indietro, con velocità angolare v. Il baricentro dei punti ottenuti è il coefficiente: la sua distanza dall’origine è R, il suo angolo è φ.</figcaption>`;
        const slider = figure.querySelector('input'), note = figure.querySelectorAll('small')[1];
        const shade = m => fade(C.accent, 0.2 + 0.8 * m / SAMPLES); // from the first point to the last
        const board = work => (ctx, w, h) => {
            const size = w / 2.7, place = ([x, y]) => [w / 2 + x * size, h / 2 - y * size];
            axes(ctx, w, h, w / 2, h / 2);
            work(ctx, place);
        };
        const [left, right] = figure.querySelectorAll('canvas');
        const sheets = [
            sheet(left, 0.95, board((ctx, place) => drawing.forEach((p, m) => dot(ctx, place(p), 1.8, shade(m))))),
            sheet(right, 0.95, board((ctx, place) => {
                const v = +slider.value;
                drawing.forEach(([x, y], m) => {
                    const a = -v * TURN * m / SAMPLES, cos = Math.cos(a), sin = Math.sin(a);
                    dot(ctx, place([x * cos - y * sin, x * sin + y * cos]), 1.8, shade(m));
                });
                const { R, phi } = terms.find(p => p.v === v);
                const centre = place([R * Math.cos(phi), R * Math.sin(phi)]);
                path(ctx, [place([0, 0]), centre], C.ink, 2);
                dot(ctx, centre, 5, C.ink);
            }))
        ];
        const update = () => {
            const { v, R, phi } = terms.find(p => p.v === +slider.value);
            figure.querySelector('.val').textContent = minus(v);
            note.textContent = `R = ${R.toFixed(2)}, φ = ${minus(phi.toFixed(2))}`;
            for (const s of sheets) s.redraw();
        };
        slider.addEventListener('input', update);
        document.addEventListener('drawing', update);
        update();
    }
};

{
    const saved = store.get('disegno');
    setDrawing(saved?.length > 8 ? saved : MOUNTAIN, false);
    for (const figure of document.querySelectorAll('[data-figure]')) {
        figure.classList.add('box');
        figures[figure.dataset.figure](figure);
    }
}
