// On every page: light and dark, colours for the figures, icons and logos.
// Loaded first thing in the body, so theme and icons are ready before the page is drawn.

const $ = id => document.getElementById(id);

// Without storage (blocked, or full) everything still works: it is just forgotten
const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* forgotten */ } }
};

const THEME_KEY = 'bradwave-theme'; // same name as in bradwave.github.io
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const C = {}; // colours of the figures, from the stylesheet

{
    const theme = storage.get(THEME_KEY);
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
}
readColours();
darkQuery.addEventListener('change', readColours);

function readColours() {
    const css = getComputedStyle(document.documentElement);
    for (const name of ['bg', 'border', 'muted', 'ink', 'accent', 'second', 'thumb']) C[name] = css.getPropertyValue('--' + name).trim();
    document.dispatchEvent(new Event('themechange'));
}

function fade(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function toggleTheme() {
    const now = document.documentElement.dataset.theme || (darkQuery.matches ? 'dark' : 'light');
    const theme = now === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    storage.set(THEME_KEY, theme);
    readColours();
}

// What stays on this device: ticked questions, answers, last drawing, code
const store = {
    get(name) {
        try { return JSON.parse(storage.get('drawingfourier-' + name)); } catch { return null; }
    },
    set(name, value) {
        storage.set('drawingfourier-' + name, JSON.stringify(value));
    }
};

function icon(name) {
    return `<svg class="ic"><use href="#i-${name}"></use></svg>`;
}

// Copies the text, and says so with a tick on the button for a moment
async function copyFrom(button, text) {
    let done = true;
    try { await navigator.clipboard.writeText(text); } catch { done = false; }
    const use = button.querySelector('use'), title = button.title;
    use.setAttribute('href', done ? '#i-check' : '#i-no');
    button.title = done ? 'Copiato' : 'Non è stato possibile copiare';
    setTimeout(() => { use.setAttribute('href', '#i-copy'); button.title = title; }, 1500);
}

document.body.insertAdjacentHTML('afterbegin', `
    <svg hidden>
        <symbol id="i-panel" class="line" viewBox="0 0 24 24"><path d="M3 4H21V20H3Z"/><path class="pane" d="M3 4H9.5V20H3Z"/></symbol>
        <symbol id="i-play" class="line" viewBox="0 0 24 24"><path d="M7 4L19 12L7 20Z"/></symbol>
        <symbol id="i-pause" class="line" viewBox="0 0 24 24"><path d="M8 5V19M16 5V19"/></symbol>
        <symbol id="i-again" class="line" viewBox="0 0 24 24"><path d="M20 12A8 8 0 1 1 17 5.8"/><path d="M17.5 1.5V6.3H12.7"/></symbol>
        <symbol id="i-copy" class="line" viewBox="0 0 24 24"><path d="M8 8H20V20H8Z"/><path d="M4 15V4H15"/></symbol>
        <symbol id="i-check" class="line" viewBox="0 0 24 24"><path d="M4 12.5L10 18L20 6"/></symbol>
        <symbol id="i-back" class="line" viewBox="0 0 24 24"><path d="M20 12H4M10 6L4 12L10 18"/></symbol>
        <symbol id="i-next" class="line" viewBox="0 0 24 24"><path d="M4 12H20M14 6L20 12L14 18"/></symbol>
        <symbol id="i-no" class="line" viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></symbol>
        <symbol id="i-pen" class="line" viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3"/></symbol>
        <symbol id="i-save" class="line" viewBox="0 0 24 24"><path d="M12 3V15M7 10L12 15L17 10M4 20H20"/></symbol>
        <symbol id="i-moon" class="line" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></symbol>
        <symbol id="i-sun" class="line" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2V5M12 19V22M2 12H5M19 12H22M4.9 4.9L7.1 7.1M16.9 16.9L19.1 19.1M4.9 19.1L7.1 16.9M16.9 7.1L19.1 4.9"/></symbol>
        ${Object.entries({
            site: '<path stroke-width="4.2" d="M32 5.6C59.600 5.600 59.600 58.400 32 44C11.600 32 47.600 23.600 32 58.400C11.600 58.400 11.600 5.600 32 20C44 29.600 20 29.600 32 5.600Z"/>',
            drawxy: '<path d="M10 49C12 22 24 8 32 17S27 50 38 50 51 34 53 17"/><path d="M53 11V17"/>',
            freehand: '<path stroke-width="4.200" d="M21 57C14 52 8 45 10 38S24 25 26 17 21 5 17 5 15 12 18 17 26 24 33 29 47 41 54 42 66 38 64 32 57 21 54 24 52 38 49 46 40 59 36 60 26 61 21 57Z"/>',
            trigono: '<circle cx="32" cy="32" r="18"/><path d="M32 32L45 19"/><circle cx="45" cy="19" r="4" fill="var(--on-accent)"/>',
            complexp: '<path d="M8 46H42V16H22V34H33V28"/>',
            motus: '<path d="M9 52C10 22 24 12 45 24"/><circle cx="45" cy="24" r="7" fill="var(--on-accent)"/>',
            desmos: '<path d="M8 32C16 6 24 6 32 32S48 58 56 32"/><path stroke-width="3" d="M32 8V56M8 32H56"/>',
            p5: '<path stroke-width="6" d="M32 12V52M14.700 22L49.300 42M14.700 42L49.300 22"/>'
        }).map(([name, shape]) => `<symbol id="logo-${name}" viewBox="0 0 64 64"><rect width="64" height="64" fill="var(--accent)"/><g fill="none" stroke="var(--on-accent)" stroke-width="5" stroke-linejoin="round">${shape}</g></symbol>`).join('')}
    </svg>`);
