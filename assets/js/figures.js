// The figures to play with. Each <figure data-figure="name"> is filled by figures[name], with the tools of canvas.js.
// Part 1
//   moto         move a point in the plane, and see x and y against time
//   verticale    a vertical line over the drawing, and the points where they meet
//   prova        type x(t) and y(t), and see the drawing; with data-target, over a drawing to match
//   congettura   sketch x and y against time for a rotating point, then compare
//   spirografo   points rotating around points, with a slider for each number
//   sfida        the same, with a drawing to match
//   elenchi      the same, with the lists R, v and phi to type, as on Desmos
// Part 2
//   disegno      draw a line, and rotating points draw it again
//   raggi        a bar for each rotating point, to turn on and off
//   base         a vector as a sum of two vectors of a base, that can turn
//   confronto    the same drawing, with N joined points and with N rotating points
// Part 3
//   tela         the coordinates of a p5.js canvas
//   colore       red, green and blue
//   passi        a program, one line at a time
//   vettore      a JavaScript array, to push, pop and loop over
// Part 4
//   baricentro   how the DFT finds one coefficient, and the drawing they rebuild
//   moltiplica   the product of two complex numbers
//   ascolto      which listeners p5.js calls

const PLAY = '<button type="button" class="icon-btn play"></button>';

const figures = {
    disegno(figure) {
        figure.innerHTML = head(figure.dataset.title || 'Disegnate una linea chiusa', PLAY) +
            `<canvas class="pad" aria-label="Foglio su cui disegnare"></canvas>
            <div class="controls with-shapes"><label class="row"><span>Punti rotanti</span><input type="range" min="1" max="100"><span class="val"></span></label>
            <div class="shapes">${Object.entries(SHAPES).map(([name, points]) => `<button type="button" class="icon-btn" data-shape="${name}" title="${name}" aria-label="${name}"><svg class="ic" viewBox="-1.1 -1.1 2.2 2.2"><polygon points="${points.map(([x, y]) => `${x.toFixed(2)},${(-y).toFixed(2)}`).join(' ')}"/></svg></button>`).join('')}</div></div>`;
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
        figure.querySelector('.shapes').addEventListener('click', e => {
            const button = e.target.closest('button');
            if (button) setDrawing(SHAPES[button.dataset.shape]);
        });

        drag(s, {
            start() { stroke = []; says.textContent = ''; },
            move(e) {
                const moves = e.getCoalescedEvents?.() || [];
                for (const move of moves.length ? moves : [e]) {
                    const p = pointer(move, s), last = stroke.at(-1);
                    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) stroke.push(p);
                }
                s.redraw();
            },
            end() {
                const points = stroke.map(([x, y]) => [(x - s.w / 2) / size(), (s.h * 0.54 - y) / size()]);
                stroke = null;
                if (points.length > 8) setDrawing(points);
                else says.textContent = 'Tenete premuto e disegnate';
                s.redraw();
            }
        });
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
        let points = [], here = [0, 0], held = false, started = 0, playing = 0, on = false;
        const button = figure.querySelector('.play');

        const unit = () => plane.w / 11;
        const place = p => [plane.w / 2 + p[0] * unit(), plane.h / 2 - p[1] * unit()];
        const length = () => points.length ? points.at(-1)[2] : 0;
        const now = () => held ? length() : playing;

        const step = () => {
            const t = performance.now() / 1000;
            if (held) {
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
            plane.moving = plots.moving = on || held;
            plane.redraw();
            plots.redraw();
            button.hidden = held || !points.length;
            button.innerHTML = icon(on ? 'pause' : 'play');
            button.title = on ? 'Ferma' : 'Avvia';
            button.setAttribute('aria-label', button.title);
        };
        const release = () => { held = false; playing = 0; play(points.length > 1); };
        drag(plane, {
            start() {
                points = [];
                held = true;
                playing = 0;
                play(false);
                started = performance.now() / 1000;
            },
            move(e) {
                const [x, y] = pointer(e, plane);
                here = [(x - plane.w / 2) / unit(), (plane.h / 2 - y) / unit()];
            },
            end: () => held && release()
        });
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
        const show = chainSheet(figure.querySelector('canvas'), figure.querySelector('.play'));
        const update = () => show(list);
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

    elenchi(figure) {
        const START = { R: '5, 8, 7, 4, 1', v: '0, 1, -1, 2, -2', phi: '0, π/2, -π/2, 0, 0' }, MOST = 300;
        figure.innerHTML = head('I vostri elenchi', PLAY) + `<canvas></canvas>
            <div class="controls lists">${Object.entries(START).map(([name, value]) => `<label><span>${name === 'phi' ? 'φ' : name} =</span><input type="text" data-name="${name}" value="${value}" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`).join('')}</div>`;
        const says = figure.querySelector('.kind'), inputs = [...figure.querySelectorAll('input')];
        const show = chainSheet(figure.querySelector('canvas'), figure.querySelector('.play'));
        // 1, 2, 3 or [1, 2, 3] or R = [1, 2, 3], as copied from drawxy too. Gives the numbers, or null
        const read = text => {
            const inside = text.replace(/^.*\[/, '').replace(/(\\right)?\].*$/, '').trim();
            const numbers = inside.split(/[,;]/).map(word => formula(word)?.(NaN));
            return numbers.every(Number.isFinite) ? numbers : null;
        };
        const update = () => {
            const lists = inputs.map(input => read(input.value)), [R, v, phi] = lists;
            inputs.forEach((input, i) => input.classList.toggle('wrong', !lists[i]));
            const alike = lists.every(list => list?.length === R?.length);
            says.innerHTML = !lists.every(Boolean) ? '' : alike ? R.length === 1 ? '1 punto' : `${R.length} punti` : `<i>R ha ${R.length} elementi, v ${v.length}, φ ${phi.length}</i>`;
            show(alike && R ? R.slice(0, MOST).map((r, i) => ({ R: r, v: v[i], phi: phi[i] })) : []);
        };
        figure.querySelector('.lists').addEventListener('input', update);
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
            <div class="controls buttons">${['unshift', 'shift', 'push', 'pop', 'for'].map(name => `<button type="button" class="btn" data-does="${name}">${name}</button>`).join('')}</div>
            <pre class="console"></pre>`;
        const cells = figure.querySelector('.cells'), output = figure.querySelector('.console');
        const show = (code, fresh = -1) => {
            cells.innerHTML = v.map((n, i) => `<button type="button" data-i="${i}"${i === fresh ? ' class="fresh"' : ''}><b>${n}</b><small>${i}</small></button>`).join('');
            for (const button of figure.querySelectorAll('[data-does]')) button.disabled = ['push', 'unshift'].includes(button.dataset.does) ? v.length >= MOST : !v.length;
            output.textContent = `${code}\n// v.length vale ${v.length}`;
        };
        // for (let i = 0; i < v.length; i++) console.log(v[i]), slow enough to follow
        let loop;
        const step = i => {
            [...cells.children].forEach((cell, k) => cell.classList.toggle('fresh', k === i));
            output.textContent = `// i = ${i}${i < v.length ? '' : `: il ciclo è finito`}\n${v.slice(0, i + 1).join('\n')}`;
            if (i < v.length) loop = setTimeout(step, 600, i + 1);
        };
        figure.addEventListener('click', e => {
            const button = e.target.closest('button');
            if (!button) return;
            clearTimeout(loop);
            const { does, i } = button.dataset;
            if (does === 'for') {
                show('');
                step(0);
            } else if (i) {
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
            `<div class="pair"><div><canvas></canvas><small class="count"></small></div><div><canvas></canvas><small></small></div></div>
            <div class="controls"><label class="row"><span>v</span><input type="range" min="-12" max="12" value="0"><span class="val"></span></label></div>
            <figcaption>A destra, ogni punto del disegno è fatto ruotare all’indietro, con velocità angolare v. Il baricentro dei punti ottenuti è il coefficiente: la sua distanza dall’origine è R, il suo angolo è φ. A sinistra, il disegno ottenuto con i coefficienti trovati finora: cercateli tutti.</figcaption>`;
        const slider = figure.querySelector('input'), [count, note] = figure.querySelectorAll('small');
        const found = new Set(), ALL = slider.max - slider.min + 1;
        const shade = m => fade(C.accent, 0.2 + 0.8 * m / SAMPLES); // from the first point to the last
        const board = work => (ctx, w, h) => {
            const size = w / 2.7, place = ([x, y]) => [w / 2 + x * size, h / 2 - y * size];
            axes(ctx, w, h, w / 2, h / 2);
            work(ctx, place);
        };
        const [left, right] = figure.querySelectorAll('canvas');
        const sheets = [
            sheet(left, 0.95, board((ctx, place) => {
                drawing.forEach((p, m) => dot(ctx, place(p), 1.8, shade(m)));
                path(ctx, trace(terms.filter(p => found.has(p.v)), 400).map(place), C.ink, 1.8);
            })),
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
            found.add(v);
            count.textContent = `${found.size} coefficienti su ${ALL}`;
            figure.querySelector('.val').textContent = minus(v);
            note.textContent = `R = ${R.toFixed(2)}, φ = ${minus(phi.toFixed(2))}`;
            for (const s of sheets) s.redraw();
        };
        slider.addEventListener('input', update);
        document.addEventListener('drawing', () => { found.clear(); update(); });
        update();
    },
    verticale(figure) {
        figure.innerHTML = head('Una retta verticale') + '<canvas class="pad" aria-label="Il disegno e una retta verticale"></canvas>';
        const says = figure.querySelector('.kind');
        let x = 0.3;
        const size = () => Math.min(s.w / 2.3, s.h / 1.7);
        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.8 : 0.45, (ctx, w, h) => {
            const place = ([x, y]) => [w / 2 + x * size(), h * 0.54 - y * size()];
            axes(ctx, w, h, ...place([0, 0]));
            path(ctx, drawing.map(place), C.ink, 2, true);
            const met = drawing.flatMap((p, i) => {
                const q = drawing[(i + 1) % SAMPLES];
                return (p[0] - x) * (q[0] - x) < 0 ? [[x, p[1] + (x - p[0]) / (q[0] - p[0]) * (q[1] - p[1])]] : [];
            });
            path(ctx, [[place([x, 0])[0], 0], [place([x, 0])[0], h]], C.accent, 1.5);
            for (const p of met) dot(ctx, place(p), 5, C.accent);
            says.textContent = `x = ${decimal(x, 2)} · ${met.length === 1 ? '1 punto' : `${met.length} punti`}`;
        });
        const move = e => { x = (pointer(e, s)[0] - s.w / 2) / size(); s.redraw(); };
        s.canvas.addEventListener('pointerdown', move);
        s.canvas.addEventListener('pointermove', move);
        document.addEventListener('drawing', s.redraw);
    },

    congettura(figure) {
        const CASES = [[1, 90], [2, 90], [2, 180], [3, 45]]; // radius, degrees per second
        const SECONDS = 8, N = 200, HIGH = 3.6;
        figure.innerHTML = head('La vostra congettura', `<button type="button" class="btn head-btn check" disabled>Confronta</button>${PLAY}`) +
            `<div class="controls buttons cases">${CASES.map(([R, w], i) => `<button type="button" class="btn" data-case="${i}">${R} u · ${w}°/s</button>`).join('')}</div>
            <div class="pair turning"><canvas aria-label="Punto che ruota"></canvas><canvas class="pad" aria-label="Grafici x-t e y-t, da disegnare"></canvas></div>
            <figcaption>Il punto parte da destra. Disegnate i grafici x-t e y-t che vi aspettate, quindi confrontateli con quelli veri.</figcaption>`;
        const [left, right] = figure.querySelectorAll('canvas'), check = figure.querySelector('.check'), says = figure.querySelector('.kind');
        let current = 0, guess, shown = false, last = null;

        const now = () => time.t / TURN * SECONDS % SECONDS;
        const at = t => { const [R, w] = CASES[current], a = w * t * TURN / 360; return [R * Math.cos(a), R * Math.sin(a)]; };
        const plane = sheet(left, w => w < 200 ? 1.5 : 1, (ctx, w, h) => {
            time.tick();
            const unit = w / 2 / HIGH, place = ([x, y]) => [w / 2 + x * unit, h / 2 - y * unit];
            grid(ctx, place, 3);
            ring(ctx, place([0, 0]), CASES[current][0] * unit, fade(C.muted, 0.5));
            path(ctx, [place([0, 0]), place(at(now()))], C.ink, 1.2);
            dot(ctx, place(at(now())), 5, C.accent);
            says.textContent = `t = ${decimal(now())} s`;
        });

        const FROM = 22;
        const row = (c, h) => ({ middle: h * (0.25 + 0.5 * c), unit: h * 0.22 / HIGH });
        const plots = sheet(right, w => w < 260 ? 1.2 : 0.62, (ctx, w, h) => {
            const across = t => FROM + t / SECONDS * (w - FROM - 8);
            ctx.font = '11px "Space Mono", monospace';
            ['x', 'y'].forEach((name, c) => {
                const { middle, unit } = row(c, h), up = v => middle - v * unit;
                if (c) path(ctx, [[0, h / 2], [w, h / 2]], C.border, 1);
                for (let t = 1; t <= SECONDS; t++) path(ctx, [[across(t), up(3)], [across(t), up(-3)]], C.border, 1);
                for (let v = -3; v <= 3; v++) path(ctx, [[FROM, up(v)], [w - 8, up(v)]], v ? C.border : C.muted, 1);
                path(ctx, [[FROM, up(3)], [FROM, up(-3)]], C.muted, 1);
                ctx.fillStyle = C.muted;
                ctx.fillText(name, 8, up(3) + 8);
                ctx.fillText('t', w - 14, middle + 13);
                for (let i = 0; i < N; i++) if (guess[c][i] != null && guess[c][i + 1] != null) path(ctx, [i, i + 1].map(k => [across(k / N * SECONDS), up(guess[c][k])]), C.accent, 2.5);
                if (!shown) return;
                path(ctx, Array.from({ length: N + 1 }, (_, i) => i / N * SECONDS).map(t => [across(t), up(at(t)[c])]), C.ink, 1.8);
                dot(ctx, [across(now()), up(at(now())[c])], 4, C.ink);
            });
        });
        const time = clock([plane, plots], figure.querySelector('.play'), SECONDS);

        const begin = which => {
            current = which;
            guess = [new Array(N + 1).fill(null), new Array(N + 1).fill(null)];
            shown = false;
            time.t = 0;
            check.disabled = true;
            check.textContent = 'Confronta';
            for (const button of figure.querySelectorAll('[data-case]')) button.setAttribute('aria-pressed', +button.dataset.case === which);
            plane.redraw();
            plots.redraw();
        };
        figure.querySelector('.cases').addEventListener('click', e => { if (e.target.dataset.case) begin(+e.target.dataset.case); });
        check.addEventListener('click', () => {
            shown = !shown;
            check.textContent = shown ? 'Nascondi' : 'Confronta';
            plots.redraw();
        });
        drag(plots, { move(e) {
            const [px, py] = pointer(e, plots), { middle, unit } = row(last.c, plots.h);
            const i = Math.round(Math.max(0, Math.min(1, (px - FROM) / (plots.w - FROM - 8))) * N), v = Math.max(-3.5, Math.min(3.5, (middle - py) / unit));
            const from = last.i ?? i, before = last.v ?? v, way = Math.sign(i - from) || 1;
            for (let k = from; k !== i + way; k += way) guess[last.c][k] = i === from ? v : before + (v - before) * (k - from) / (i - from);
            Object.assign(last, { i, v });
            check.disabled = false;
            plots.redraw();
        }, start(e) { last = { c: pointer(e, plots)[1] > plots.h / 2 ? 1 : 0 }; } });
        begin(0);
        time.play(!calm.matches);
    },

    raggi(figure) {
        const MOST = 12;
        const off = new Set();
        figure.innerHTML = head('Un punto alla volta', '<button type="button" class="btn head-btn" data-all="0">Nessuno</button><button type="button" class="btn head-btn" data-all="1">Tutti</button>') +
            '<canvas></canvas><div class="bars"></div><figcaption>Una barra per ogni punto rotante: l’altezza è il raggio R, il numero la velocità angolare v.</figcaption>';
        const bars = figure.querySelector('.bars');
        const list = () => terms.filter(p => Math.abs(p.v) <= MOST);
        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.75 : 0.45, (ctx, w, h) => {
            const size = Math.min(w / 2.3, h / 1.7), place = ([x, y]) => [w / 2 + x * size, h * 0.54 - y * size];
            const used = list().filter(p => !off.has(p.v));
            path(ctx, drawing.map(place), C.thumb, 1, true);
            if (used.length) path(ctx, trace(used).map(place), C.accent, 2.5);
            if (used.length === 1 && !used[0].v) dot(ctx, place(chain(used, 0)[0]), 4, C.accent);
        });
        const mark = () => { for (const bar of bars.children) bar.setAttribute('aria-pressed', !off.has(+bar.dataset.v)); s.redraw(); };
        const build = () => {
            const most = Math.max(...list().map(p => p.R));
            bars.innerHTML = [...list()].sort((a, b) => a.v - b.v).map(({ v, R }) => `<button type="button" data-v="${v}" title="v = ${minus(v)}, R = ${decimal(R, 2)}" aria-label="v = ${minus(v)}, R = ${decimal(R, 2)}"><i style="height: ${(100 * R / most).toFixed(1)}%"></i><small>${v % 3 ? '' : minus(v)}</small></button>`).join('');
            mark();
        };
        const set = (v, on) => { if (on) off.delete(v); else off.add(v); mark(); };
        // One press can go over many bars
        let turning = null;
        bars.addEventListener('pointerdown', e => {
            const bar = e.target.closest('button');
            if (!bar) return;
            bar.releasePointerCapture?.(e.pointerId);
            turning = off.has(+bar.dataset.v);
            set(+bar.dataset.v, turning);
        });
        bars.addEventListener('pointermove', e => {
            const bar = turning !== null && document.elementFromPoint(e.clientX, e.clientY)?.closest('.bars button');
            if (bar && off.has(+bar.dataset.v) === turning) set(+bar.dataset.v, turning);
        });
        for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { turning = null; });
        figure.addEventListener('click', e => {
            const { all, v } = e.target.closest('button')?.dataset || {};
            if (all) {
                off.clear();
                if (all === '0') for (const p of list()) off.add(p.v);
                mark();
            } else if (v && !e.detail) set(+v, off.has(+v)); // from the keyboard
        });
        document.addEventListener('drawing', build);
        build();
    },

    base(figure) {
        const MOST = 6;
        figure.innerHTML = head('Una base di due vettori') + `<canvas class="pad" aria-label="Piano con un vettore da trascinare"></canvas>
            <div class="controls"><label class="row"><span>Ruotate la base</span><input type="range" min="0" max="90" step="5" value="0"><span class="val"></span></label></div>
            <figcaption>Trascinate il vettore w: per ogni base ci sono due soli numeri che lo ricostruiscono.</figcaption>`;
        const slider = figure.querySelector('input'), says = figure.querySelector('.kind');
        let w = [5, 3];
        const unit = () => s.h / 2 / (MOST + 0.4);
        const s = sheet(figure.querySelector('canvas'), width => width < 500 ? 0.95 : 0.6, (ctx, width, h) => {
            const place = ([x, y]) => [width / 2 + x * unit(), h / 2 - y * unit()];
            const angle = slider.value * TURN / 360, v = [Math.cos(angle), Math.sin(angle)], u = [-v[1], v[0]];
            const a = w[0] * v[0] + w[1] * v[1], b = w[0] * u[0] + w[1] * u[1], corner = v.map(c => a * c);
            grid(ctx, place, MOST);
            arrow(ctx, place([0, 0]), place(corner), fade(C.accent, 0.45), 3);
            arrow(ctx, place(corner), place(w), fade(C.second, 0.6), 3);
            arrow(ctx, place([0, 0]), place(v), C.accent, 3);
            arrow(ctx, place([0, 0]), place(u), C.second, 3);
            arrow(ctx, place([0, 0]), place(w), C.ink, 2);
            ctx.font = '700 12px "Space Mono", monospace';
            for (const [name, p, colour] of [['v', v, C.accent], ['u', u, C.second], ['w', w, C.ink]]) {
                ctx.fillStyle = colour;
                ctx.fillText(name, place(p)[0] + 7, place(p)[1] - 5);
            }
            const digits = slider.value % 90 ? 2 : 1;
            says.textContent = `w = ${decimal(a, digits)} v ${b < -0.004 ? '−' : '+'} ${decimal(Math.abs(b), digits)} u`;
            figure.querySelector('.val').textContent = slider.value + '°';
        });
        drag(s, { move(e) {
            const [x, y] = pointer(e, s);
            w = [(x - s.w / 2) / unit(), (s.h / 2 - y) / unit()].map(c => Math.max(-MOST, Math.min(MOST, Math.round(c * 2) / 2)));
            s.redraw();
        } });
        slider.addEventListener('input', s.redraw);
    },

    colore(figure) {
        const NAMES = { r: 'rosso', g: 'verde', b: 'blu' };
        figure.innerHTML = head('Mescolate un colore') + `<div class="swatch"></div>
            <div class="controls">${Object.entries(NAMES).map(([key, name]) => `<label class="row"><span>${name}</span><input type="range" min="0" max="255" value="220" data-key="${key}"><span class="val"></span></label>`).join('')}</div><pre class="console"></pre>`;
        const inputs = [...figure.querySelectorAll('input')];
        const update = () => {
            const [r, g, b] = inputs.map(input => +input.value);
            for (const input of inputs) input.nextElementSibling.textContent = input.value;
            figure.querySelector('.swatch').style.background = `rgb(${r}, ${g}, ${b})`;
            figure.querySelector('.console').textContent = r === g && g === b ? `background(${r}); // un grigio: basta un numero` : `background(${r}, ${g}, ${b});`;
        };
        figure.addEventListener('input', update);
        update();
    },

    passi(figure) {
        const LINES = [
            ['let a;', 'crea la variabile a, ma non la inizializza'],
            ['a = 2;', 'assegna ad a il valore 2'],
            ['a = FIRST;', 'le assegna un altro valore: cambiatelo'],
            ['a++;', 'incrementa di 1 il valore di a'],
            ['a += 3;', 'incrementa di 3 il valore di a'],
            ['a -= 2;', 'decrementa di 2 il valore di a'],
            ['if (a == 5) {', 'è uguale a 5? (notare il doppio segno di uguaglianza!)'],
            ['  a = a * 2 - 1;', 'solo se a è uguale a 5'],
            ['} else {', ''],
            ['  a = -a;', 'solo se a è diverso da 5: diventa il suo opposto'],
            ['}', '']
        ];
        figure.innerHTML = head('Una riga alla volta', `<button type="button" class="icon-btn back" title="Indietro" aria-label="Indietro">${icon('back')}</button><button type="button" class="icon-btn onward" title="Avanti" aria-label="Avanti">${icon('next')}</button>`) +
            `<ol class="steps">${LINES.map(([code, note]) => `<li><code>${code.replace('<', '&lt;').replace('FIRST', '<input type="number" value="3" step="1" aria-label="Valore di a">')}</code>${note ? `<small>// ${note}</small>` : ''}</li>`).join('')}</ol>`;
        const says = figure.querySelector('.kind'), rows = figure.querySelectorAll('.steps li'), first = figure.querySelector('.steps input');
        const back = figure.querySelector('.back'), onward = figure.querySelector('.onward');
        let step = 0, story;
        const show = () => {
            rows.forEach((row, i) => row.classList.toggle('on', i === story[step][0]));
            says.innerHTML = `<i>a = ${story[step][1] === undefined ? 'undefined' : minus(story[step][1])}</i>${step === story.length - 1 ? ' · fine' : ''}`;
            back.disabled = !step;
            onward.disabled = step === story.length - 1;
        };
        // Each step: the line that has just been run, and what a is after it
        const tell = () => {
            const n = Math.trunc(+first.value) || 0, a = n + 2;
            story = [[0, undefined], [1, 2], [2, n], [3, n + 1], [4, n + 4], [5, a], [6, a], a === 5 ? [7, 9] : [9, -a + 0]];
            show();
        };
        back.addEventListener('click', () => { step--; show(); });
        onward.addEventListener('click', () => { step++; show(); });
        first.addEventListener('input', () => { step = Math.min(step, 2); tell(); });
        tell();
    },

    moltiplica(figure) {
        const MOST = 4;
        figure.innerHTML = head('Il prodotto di due numeri complessi') + `<canvas class="pad" aria-label="Piano complesso con due punti da trascinare"></canvas>
            <div class="controls readout"><span></span><span></span><span></span></div>
            <figcaption>Trascinate x e y. Come si ottengono la lunghezza e l’angolo del prodotto?</figcaption>`;
        const points = [[1.5, 0.5], [0.5, 1.5]], cells = figure.querySelectorAll('.readout span');
        let held = 0;
        const unit = () => s.h / 2 / (MOST + 0.4);
        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.95 : 0.6, (ctx, w, h) => {
            const place = ([x, y]) => [w / 2 + x * unit(), h / 2 - y * unit()], [[a, b], [c, d]] = points;
            grid(ctx, place, MOST);
            [['x', points[0], C.ink], ['y', points[1], C.second], ['x · y', [a * c - b * d, a * d + b * c], C.accent]].forEach(([name, p, colour], i) => {
                arrow(ctx, place([0, 0]), place(p), colour, 2);
                if (i < 2) dot(ctx, place(p), 6, colour);
                ctx.fillStyle = colour;
                ctx.font = '700 12px "Space Mono", monospace';
                ctx.fillText(name, place(p)[0] + 9, place(p)[1] - 7);
                const angle = Math.round(Math.atan2(p[1], p[0]) * 360 / TURN);
                cells[i].innerHTML = `<b style="color: ${colour}">${name}</b> ${decimal(Math.hypot(...p), 2)} <span>∠</span> ${(angle + 360) % 360}°`;
            });
        });
        const read = e => { const [x, y] = pointer(e, s); return [(x - s.w / 2) / unit(), (s.h / 2 - y) / unit()]; };
        drag(s, { move(e) {
            const p = read(e), long = Math.max(1, Math.hypot(...p) / 2); // no longer than 2, so the product stays in the plane
            points[held] = p.map(c => Math.round(c / long * 10) / 10);
            s.redraw();
        }, start(e) {
            const [near, far] = points.map(q => Math.hypot(q[0] - read(e)[0], q[1] - read(e)[1]));
            held = near <= far ? 0 : 1;
        } });
    },

    ascolto(figure) {
        figure.innerHTML = head('In ascolto') + `<canvas class="pad" aria-label="Tela su cui disegnare"></canvas>
            <div class="controls"><label class="row"><span>slider</span><input type="range"><span class="val"></span></label></div><pre class="console" aria-live="polite"></pre>
            <figcaption>Disegnate sulla tela, poi trascinate lo slider. A che cosa serve <code>isMousePressed</code>?</figcaption>`;
        const says = figure.querySelector('.kind'), output = figure.querySelector('.console'), slider = figure.querySelector('input');
        let isMousePressed = false, line = [], log = [], down = null;

        const s = sheet(figure.querySelector('canvas'), w => w < 500 ? 0.6 : 0.35, ctx => { if (line.length) path(ctx, line, C.accent, 2.5); });
        const heard = name => {
            if (log.at(-1)?.name === name) log.at(-1).times++;
            else log.push({ name, times: 1 });
            log = log.slice(-5);
            show();
        };
        const show = () => {
            says.innerHTML = `isMousePressed = <i>${isMousePressed}</i>`;
            figure.querySelector('.val').textContent = slider.value;
            output.textContent = log.length ? log.map(({ name, times }) => name + (times > 1 ? ` × ${times}` : '')).join('\n') : '// nessun evento';
        };
        const inside = e => {
            const box = s.canvas.getBoundingClientRect(), p = [e.clientX - box.left, e.clientY - box.top];
            return p[0] >= 0 && p[1] >= 0 && p[0] <= s.w && p[1] <= s.h && p;
        };
        // As in p5.js: mouseDragged() hears the whole page, the other two only the canvas
        figure.addEventListener('pointerdown', e => {
            if (e.target !== s.canvas && e.target !== slider) return;
            down = e.pointerId;
            if (e.target === slider) return;
            e.preventDefault();
            isMousePressed = true;
            line = [];
            heard('canvasMousePressed()');
            s.redraw();
        });
        window.addEventListener('pointermove', e => {
            if (e.pointerId !== down) return;
            if (isMousePressed) { line.push(pointer(e, s)); s.redraw(); }
            heard('mouseDragged()');
        });
        window.addEventListener('pointerup', e => {
            if (e.pointerId !== down) return;
            down = null;
            if (!inside(e)) return;
            isMousePressed = false;
            heard('canvasMouseReleased()');
        });
        window.addEventListener('pointercancel', () => { down = null; });
        slider.addEventListener('input', show);
        show();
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
