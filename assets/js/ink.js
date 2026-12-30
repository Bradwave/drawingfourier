// The look of the code: weight and quiet signs rather than many colours, line numbers, guides for the indents.
// Used by the blocks to read (<pre><code>), by the editors of code.js and by the figure `passi`.

const TOKENS = new RegExp([
    String.raw`(?<remark>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))`,
    String.raw`(?<value>"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|${'`'}(?:\\.|[^${'`'}\\])*${'`'}?|\b\d+(?:\.\d+)?\b|\b(?:true|false|null|undefined)\b)`,
    String.raw`(?<=\bfunction\s+)(?<name>[\w$]+)`,
    String.raw`\b(?<word>let|const|var|function|return|if|else|for|while|do|of|in|new|class|break|continue|switch|case|default|typeof|this)\b`,
    String.raw`(?<sign>[^\w\s$"'${'`'}]+?(?=\/[/*]|[\w\s$"'${'`'}]|$))`
].join('|'), 'g');

const plain = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// The code as HTML
function ink(code) {
    let html = '', from = 0;
    for (const match of code.matchAll(TOKENS)) {
        const [kind] = Object.entries(match.groups).find(([, text]) => text !== undefined);
        // A comment can go on for many lines: each has its own
        html += plain(code.slice(from, match.index)) + match[0].split('\n').map(part => `<span class="${kind}">${plain(part)}</span>`).join('\n');
        from = match.index + match[0].length;
    }
    return html + plain(code.slice(from));
}

// The same, line by line, with numbers and guides
function inkLines(code) {
    return ink(code).split('\n')
        .map(line => `<span class="line-of-code">${line.replace(/^(?:  |\t)+/, indent => indent.replace(/  |\t/g, '<i>$&</i>'))}</span>`)
        .join('\n');
}

for (const code of document.querySelectorAll('pre > code')) {
    const text = code.textContent.trimEnd();
    if (text.includes('\n')) {
        code.classList.add('numbered');
        code.innerHTML = inkLines(text);
    } else {
        code.innerHTML = ink(text);
    }
}
