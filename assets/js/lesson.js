// In the lessons: the index, the questions to tick off, the buttons that copy the code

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

// Questions: a click on the number ticks it off
{
    const ticked = store.get('fatti') || {};
    const done = new Set(ticked[page]?.done);
    let section = '', total = 0;
    for (const part of document.querySelectorAll('main > h2, main > ol')) {
        if (part.tagName === 'H2') {
            section = part.id;
            continue;
        }
        [...part.children].forEach((item, i) => {
            const number = part.start + i, name = `${section}-${number}`;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'done';
            button.textContent = number;
            button.title = 'Segna come fatto';
            button.setAttribute('aria-label', `Quesito ${number}: fatto`);
            button.setAttribute('aria-pressed', done.has(name));
            button.addEventListener('click', () => {
                if (!done.delete(name)) done.add(name);
                button.setAttribute('aria-pressed', done.has(name));
                ticked[page] = { done: [...done], total };
                store.set('fatti', ticked);
            });
            item.prepend(button);
            total++;
        });
    }
}

// Copy the code
for (const code of document.querySelectorAll('pre > code')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy icon-btn';
    button.title = 'Copia';
    button.setAttribute('aria-label', 'Copia');
    button.innerHTML = icon('copy');
    button.addEventListener('click', async () => {
        await navigator.clipboard.writeText(code.textContent);
        button.innerHTML = icon('check');
        setTimeout(() => { button.innerHTML = icon('copy'); }, 1500);
    });
    code.parentElement.append(button);
}
