// In the lessons: the index, the questions (to tick off, to answer, to check), the buttons that copy the code

const page = location.pathname.split('/').pop().replace('.html', '');

// Index: open beside the text, closed when there is no room
function toggleIndex(hide) {
    document.body.classList.toggle('index-hidden', hide);
    const button = $('index-btn');
    const open = !document.body.classList.contains('index-hidden');
    button.setAttribute('aria-expanded', open);
    button.title = open ? 'Nascondi l’indice' : 'Mostra l’indice';
    button.setAttribute('aria-label', button.title);
}
toggleIndex(innerWidth <= 900);

// The section on screen: the last title that went past the top quarter
{
    const links = [...document.querySelectorAll('.index ul a')];
    const spy = () => {
        const passed = links.filter(link => $(link.hash.slice(1)).getBoundingClientRect().top < innerHeight / 4);
        for (const link of links) link.classList.toggle('active', link === passed.at(-1));
    };
    addEventListener('scroll', spy, { passive: true });
    addEventListener('load', spy);
}

// Questions: a click on the number ticks one off, the pen opens a place for the answer. Some can be checked:
// <li data-fields="x(t) =; y(t) =" data-answer="cos(t); sin(t)">, where any equal formula is right
{
    const ticked = store.get('fatti') || {}, written = store.get('risposte') || {};
    const done = new Set(ticked[page]?.done), answers = written[page] || {};
    const questions = [];
    let title = '', section = '';

    for (const part of document.querySelectorAll('main > h2, main > ol')) {
        if (part.tagName === 'H2') {
            section = part.id;
            title = part.firstChild.textContent.trim();
            continue;
        }
        [...part.children].forEach((item, i) => {
            const number = part.start + i;
            // This runs before MathJax: the text still has the formulas as they are written
            questions.push({ item, number, title, name: `${section}-${number}`, text: item.textContent.replace(/\s+/g, ' ').trim() });
        });
    }

    for (const question of questions) {
        const { item, number, name } = question;
        const tick = document.createElement('button');
        tick.type = 'button';
        tick.className = 'done';
        tick.textContent = number;
        tick.title = 'Segna come fatto';
        tick.setAttribute('aria-label', `Quesito ${number}: fatto`);
        const mark = yes => {
            if (yes) done.add(name); else done.delete(name);
            tick.setAttribute('aria-pressed', yes);
            ticked[page] = { done: [...done], total: questions.length };
            store.set('fatti', ticked);
        };
        tick.setAttribute('aria-pressed', done.has(name));
        tick.addEventListener('click', () => mark(!done.has(name)));
        item.prepend(tick);

        const pen = document.createElement('button');
        pen.type = 'button';
        pen.className = 'pen icon-btn';
        pen.innerHTML = icon('pen');
        pen.title = 'Scrivete la risposta';
        pen.setAttribute('aria-label', `Quesito ${number}: scrivete la risposta`);
        item.append(' ', pen);

        if (item.dataset.answer) item.append(checker(item.dataset, () => mark(true)));

        const field = document.createElement('textarea');
        field.className = 'answer';
        field.rows = 1;
        field.setAttribute('aria-label', `Risposta al quesito ${number}`);
        field.value = answers[name] || '';
        const open = yes => { field.hidden = !yes; pen.setAttribute('aria-expanded', yes); fit(field); };
        field.addEventListener('input', () => {
            if (field.value.trim()) answers[name] = field.value; else delete answers[name];
            written[page] = answers;
            store.set('risposte', written);
            fit(field);
            count();
        });
        pen.addEventListener('click', () => { open(field.hidden || !!field.value.trim()); if (!field.hidden) field.focus(); });
        item.append(field);
        open(!!field.value);
    }

    // All the answers together, at the end of the lesson
    const all = document.createElement('div');
    all.className = 'box answers';
    all.innerHTML = `<div class="box-head"><h3>Le vostre risposte</h3><span class="kind"></span>
        <button type="button" class="icon-btn" data-does="copy" title="Copia" aria-label="Copia le risposte">${icon('copy')}</button>
        <button type="button" class="icon-btn" data-does="save" title="Scarica" aria-label="Scarica le risposte">${icon('save')}</button></div>`;
    document.querySelector('main .next').before(all);

    function count() {
        const n = Object.keys(answers).length;
        all.hidden = !n;
        all.querySelector('.kind').textContent = `${n} su ${questions.length}`;
    }
    function asText() {
        let last = '';
        return [document.querySelector('h1').textContent, ...questions.filter(q => answers[q.name]).map(({ title, number, text, name }) => {
            const head = title === last ? '' : `${last = title}\n\n`;
            return `${head}${number}. ${text}\n> ${answers[name].trim().replaceAll('\n', '\n> ')}`;
        })].join('\n\n') + '\n';
    }
    all.addEventListener('click', e => {
        const button = e.target.closest('button');
        if (button?.dataset.does === 'copy') copyFrom(button, asText());
        if (button?.dataset.does === 'save') {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([asText()], { type: 'text/plain' }));
            link.download = `risposte-${page}.txt`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
    });
    count();
    addEventListener('resize', () => { for (const { item } of questions) fit(item.querySelector('.answer')); });
}

// As tall as its text
function fit(field) {
    field.style.height = 0;
    field.style.height = field.scrollHeight + 2 + 'px';
}

// Fields to fill in, and a button that says whether they are right, never what is wrong
function checker({ fields, answer }, right) {
    const form = document.createElement('form'), answers = answer.split(';').map(formula);
    form.className = 'verify';
    form.innerHTML = fields.split(';').map(name => `<label><span>${name.trim()}</span><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`).join('') +
        '<button type="submit" class="btn">Verifica</button><span role="status"></span>';
    const inputs = [...form.querySelectorAll('input')], says = form.querySelector('[role]');
    const TIMES = [-2.3, -0.7, 0, 0.4, 1.1, 2.9, 5.3];
    form.addEventListener('submit', e => {
        e.preventDefault();
        const read = inputs.map(input => formula(input.value));
        inputs.forEach((input, i) => input.classList.toggle('wrong', !read[i]));
        const good = read.every((f, i) => f && TIMES.every(t => Math.abs(f(t) - answers[i](t)) < 1e-6));
        says.textContent = good ? 'Giusto!' : read.every(Boolean) ? 'Non ancora' : 'Manca qualcosa';
        says.className = good ? 'good' : '';
        if (good) right();
    });
    form.addEventListener('input', e => { says.textContent = ''; e.target.classList.remove('wrong'); });
    return form;
}

// Copy the code
for (const code of document.querySelectorAll('pre > code')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy icon-btn';
    button.title = 'Copia';
    button.setAttribute('aria-label', 'Copia');
    button.innerHTML = icon('copy');
    button.addEventListener('click', () => copyFrom(button, code.textContent));
    code.parentElement.append(button);
}
