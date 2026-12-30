// What the figures are made with: the drawing and its transform, canvases, sliders, formulas

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const TURN = 2 * Math.PI;

// ---------- The drawing: a closed line, the same in every figure and in every lesson ----------

const SAMPLES = 256;    // points kept of a drawing, evenly spaced, with x and y from -1 to 1
const MOUNTAIN = [[-1, -0.5], [-0.62, 0.05], [-0.5, -0.05], [-0.12, 0.66], [0.02, 0.36], [0.13, 0.47], [0.44, -0.04], [0.56, 0.1], [1, -0.5]];

const SHAPES = {
    Montagna: MOUNTAIN,
    Cerchio: Array.from({ length: SAMPLES }, (_, i) => [0.72 * Math.cos(i * TURN / SAMPLES), 0.72 * Math.sin(i * TURN / SAMPLES)]),
    Quadrato: [[0.65, 0.65], [-0.65, 0.65], [-0.65, -0.65], [0.65, -0.65]],
    Stella: Array.from({ length: 10 }, (_, i) => [0, TURN / 4].map(a => Math.sin(i * TURN / 10 + a) * (i % 2 ? 0.35 : 0.85))),
    Cuore: Array.from({ length: 90 }, (_, i) => i * TURN / 90).map(t => [0.8 * Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 20 + 0.06])
};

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
    const fit = () => {
        const w = canvas.clientWidth;
        if (!w || w === self.w) return;
        self.w = w;
        self.h = Math.round(w * (typeof ratio === 'function' ? ratio(w) : ratio));
        canvas.style.height = self.h + 'px';
        canvas.width = w * (devicePixelRatio || 1);
        canvas.height = self.h * (devicePixelRatio || 1);
        self.redraw();
    };
    new ResizeObserver(() => requestAnimationFrame(fit)).observe(canvas); // the next frame: it changes the height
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

function arrow(ctx, from, to, colour, width = 2) {
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]), long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (long < 2) return;
    const tip = Math.min(9, long / 2), wing = side => [to[0] - tip * Math.cos(a + side), to[1] - tip * Math.sin(a + side)];
    path(ctx, [from, to], colour, width);
    path(ctx, [wing(0.5), to, wing(-0.5)], colour, width);
}

// A grid with a line for each unit, and the axes
function grid(ctx, place, most) {
    for (let i = -most; i <= most; i++) {
        path(ctx, [place([i, -most]), place([i, most])], i ? C.border : C.muted, 1);
        path(ctx, [place([-most, i]), place([most, i])], i ? C.border : C.muted, 1);
    }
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

// While a pointer is held on the canvas: start(e), which can refuse by returning false, move(e), end(e).
// A second finger is ignored
function drag(s, { start = () => {}, move, end = () => {} }) {
    let held = null;
    s.canvas.addEventListener('pointerdown', e => {
        if (held !== null || e.button || start(e) === false) return;
        e.preventDefault();
        s.canvas.setPointerCapture(e.pointerId);
        held = e.pointerId;
        move(e);
    });
    s.canvas.addEventListener('pointermove', e => { if (e.pointerId === held) move(e); });
    for (const type of ['pointerup', 'pointercancel']) {
        s.canvas.addEventListener(type, e => {
            if (e.pointerId !== held) return;
            held = null;
            end(e);
        });
    }
}

// A chain of rotating points and the line it draws, as large as it can be
function chainSheet(canvas, button) {
    let list = [], line = [];
    const s = sheet(canvas, w => w < 500 ? 0.9 : 0.6, (ctx, w, h) => {
        time.tick();
        axes(ctx, w, h, w / 2, h / 2);
        if (!list.length) return;
        const size = Math.min(w, h) / 2.15 / Math.max(1e-6, list.reduce((sum, p) => sum + Math.abs(p.R), 0));
        const place = ([x, y]) => [w / 2 + x * size, h / 2 - y * size];
        const t = time.t % TURN, until = Math.floor(t / TURN * (line.length - 1));
        const places = [[0, 0], ...chain(list, t)].map(place);
        path(ctx, line.map(place), fade(C.accent, 0.3), 1.5);
        path(ctx, [...line.slice(0, until + 1).map(place), places.at(-1)], C.accent, 2);
        drawChain(ctx, places, [0, ...list.map(p => Math.abs(p.R))], size);
    });
    const time = clock([s], button, 12);
    time.play(!calm.matches);
    return points => {
        list = points;
        line = list.length ? trace(list, 1440) : [];
        s.redraw();
    };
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
const decimal = (x, digits = 1) => minus((+x.toFixed(digits) + 0).toFixed(digits).replace('.', ',')); // no −0,0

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
