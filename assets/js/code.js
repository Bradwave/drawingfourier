// Code to edit and run in the page: <figure data-code="name" data-title="…"> with the starting code in a <pre>.
// It runs in a frame of its own, with p5.js, where it cannot touch the page. What is written stays on this device.

const P5 = 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.0/p5.min.js';

// Put before the code: sends back what it prints, its errors and the height of the canvas
const REPORT = `(first => {
    const lines = [];
    const send = message => parent.postMessage(message, '*');
    console.log = (...words) => {
        lines.push(words.map(w => typeof w === 'object' ? JSON.stringify(w) : String(w)).join(' '));
        if (lines.length > 100) lines.shift();
    };
    window.addEventListener('error', e => { lines.push('!' + (e.lineno > first ? 'Riga ' + (e.lineno - first) + ': ' : '') + e.message); });
    let sent = '';
    setInterval(() => {
        const text = lines.join('\\n');
        if (text !== sent) send({ text: sent = text });
    }, 150);
    new ResizeObserver(() => send({ height: document.body.scrollHeight })).observe(document.documentElement);
})`;

for (const figure of document.querySelectorAll('[data-code]')) {
    const name = 'codice-' + figure.dataset.code;
    const start = figure.querySelector('pre').textContent.trim();
    figure.classList.add('box');
    figure.innerHTML = `
        <div class="box-head"><h3>${figure.dataset.title}</h3><span class="kind"></span>
            <button type="button" class="btn head-btn run" title="Ctrl + Invio">${icon('play')}Esegui</button>
            <button type="button" class="icon-btn copy-code" title="Copia" aria-label="Copia">${icon('copy')}</button>
            <button type="button" class="icon-btn again" title="Torna al codice iniziale" aria-label="Torna al codice iniziale">${icon('again')}</button>
        </div>
        <textarea class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Codice"></textarea>
        <iframe class="stage" sandbox="allow-scripts" title="Risultato"></iframe>
        <pre class="console" aria-label="Console"></pre>`;
    const editor = figure.querySelector('.editor'), stage = figure.querySelector('.stage'), output = figure.querySelector('.console');

    const fit = () => {
        const lines = editor.value.split('\n').length;
        editor.style.height = Math.min(26, Math.max(6, lines) * 1.6 + 2) * 0.8 + 'rem';
    };
    editor.value = store.get(name) || start;
    fit();
    editor.addEventListener('input', () => {
        store.set(name, editor.value === start ? null : editor.value);
        fit();
    });

    const run = () => {
        output.textContent = '';
        const code = editor.value.replaceAll('</script', '<\\/script');
        const draws = /\bfunction\s+(setup|draw)\b/.test(code);
        stage.classList.toggle('on', draws);
        if (!draws) stage.style.height = 0;
        const before = `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}canvas{display:block;margin:auto;max-width:100%;height:auto!important}</style><body>
            <script>${REPORT}(FIRST)</script>${draws ? `<script src="${P5}"></script>` : ''}<script>`;
        // The errors count the lines of the code, not those of the page around it
        const first = before.split('\n').length - 1;
        stage.srcdoc = before.replace('(FIRST)', `(${first})`) + code + '\n</script></body>';
    };
    figure.querySelector('.run').addEventListener('click', run);
    editor.addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            run();
        } else if (e.key === 'Tab' && !e.shiftKey && editor.dataset.typed) {
            e.preventDefault();
            document.execCommand('insertText', false, '  ');
        } else if (e.key === 'Escape') {
            delete editor.dataset.typed; // then Tab leaves the editor
        } else if (e.key.length === 1) {
            editor.dataset.typed = 'yes';
        }
    });
    figure.querySelector('.again').addEventListener('click', () => {
        if (editor.value === start) return;
        editor.focus();
        editor.select();
        document.execCommand('insertText', false, start); // so it can be undone
    });
    figure.querySelector('.copy-code').addEventListener('click', e => copyFrom(e.currentTarget, editor.value));

    // An error leads to its line
    const goTo = line => {
        const lines = editor.value.split('\n'), from = lines.slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
        editor.focus();
        editor.setSelectionRange(from, from + (lines[line - 1] || '').length);
        editor.scrollTop = editor.scrollHeight * (line - 4) / lines.length;
    };

    window.addEventListener('message', e => {
        if (e.source !== stage.contentWindow) return;
        if (typeof e.data.height === 'number' && stage.classList.contains('on')) stage.style.height = Math.min(700, e.data.height) + 'px';
        if (typeof e.data.text === 'string') {
            output.replaceChildren(...e.data.text.split('\n').flatMap(line => {
                const where = line.match(/^!Riga (\d+)/), part = document.createElement(where ? 'button' : line.startsWith('!') ? 'b' : 'span');
                part.textContent = line.replace(/^!/, '');
                if (where) part.addEventListener('click', () => goTo(+where[1]));
                return [part, '\n'];
            }));
            output.scrollTop = output.scrollHeight;
        }
    });
}
