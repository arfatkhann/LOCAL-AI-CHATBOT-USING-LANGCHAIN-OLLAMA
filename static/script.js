// ============================================
// STATE
// ============================================
let currentChatId  = null;
let isStreaming    = false;
let isRecording    = false;
let recognition    = null;
let lastUserMsg    = '';
let showTimestamps = true;

// ============================================
// ELEMENTS
// ============================================
const $  = id => document.getElementById(id);
const messageInput    = $('messageInput');
const sendBtn         = $('sendBtn');
const voiceBtn        = $('voiceBtn');
const newChatBtn      = $('newChatBtn');
const uploadFileBtn   = $('uploadFileBtn');
const attachBtn       = $('attachBtn');
const fileInput       = $('fileInput');
const chatMessages    = $('chatMessages');
const historyList     = $('historyList');
const chatTitle       = $('chatTitle');
const settingsBtn     = $('settingsBtn');
const settingsModal   = $('settingsModal');
const closeSettings   = $('closeSettings');
const darkModeToggle  = $('darkModeToggle');
const fontSizeSelect  = $('fontSizeSelect');
const timestampToggle = $('timestampToggle');
const sidebarToggle   = $('sidebarToggle');
const sidebar         = $('sidebar');
const toast           = $('toast');
const toastText       = $('toastText');
const scrollBtn       = $('scrollBtn');
const charCount       = $('charCount');
const clearChatBtn    = $('clearChatBtn');
const confirmModal    = $('confirmModal');
const confirmCancel   = $('confirmCancel');
const confirmClear    = $('confirmClear');
const shareBtn        = $('shareBtn');

// ============================================
// TOAST
// ============================================
let toastTimer;
function showToast(msg, duration = 2400) {
    clearTimeout(toastTimer);
    toastText.textContent = msg;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ============================================
// TIME
// ============================================
function getTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ============================================
// TEXTAREA AUTO-RESIZE
// ============================================
messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 200) + 'px';
    const len = messageInput.value.length;
    sendBtn.disabled = len === 0 || isStreaming;
    charCount.textContent = len > 0 ? `${len} / 4000` : '';
});

// ============================================
// SIDEBAR TOGGLE
// ============================================
sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
document.addEventListener('click', e => {
    if (window.innerWidth <= 680 && sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) && e.target !== sidebarToggle) {
        sidebar.classList.remove('open');
    }
});

// ============================================
// SCROLL FAB
// ============================================
chatMessages.addEventListener('scroll', () => {
    const nearBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 120;
    scrollBtn.classList.toggle('visible', !nearBottom);
});
scrollBtn.addEventListener('click', () => chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' }));

function scrollBottom(force = false) {
    const nearBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight < 200;
    if (nearBottom || force) chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
}

// ============================================
// PREFERENCES
// ============================================
function applyDarkMode(on) {
    document.body.classList.toggle('dark', on);
    localStorage.setItem('darkMode', on ? '1' : '0');
}

function applyFontSize(size) {
    document.body.classList.remove('font-small', 'font-medium', 'font-large');
    document.body.classList.add('font-' + size);
    localStorage.setItem('fontSize', size);
}

function applyTimestamps(on) {
    showTimestamps = on;
    localStorage.setItem('timestamps', on ? '1' : '0');
    document.querySelectorAll('.msg-time').forEach(el => {
        el.style.display = on ? '' : 'none';
    });
}

// Load preferences on boot
(function loadPreferences() {
    if (localStorage.getItem('darkMode') === '1') {
        darkModeToggle.checked = true;
        applyDarkMode(true);
    }
    const fs = localStorage.getItem('fontSize') || 'medium';
    fontSizeSelect.value = fs;
    applyFontSize(fs);

    const ts = localStorage.getItem('timestamps') !== '0';
    timestampToggle.checked = ts;
    showTimestamps = ts;
})();

// Settings events
settingsBtn.addEventListener('click',   () => settingsModal.classList.add('open'));
closeSettings.addEventListener('click', () => settingsModal.classList.remove('open'));
settingsModal.addEventListener('click', e => {
    if (e.target === settingsModal) settingsModal.classList.remove('open');
});

darkModeToggle.addEventListener('change', e => {
    applyDarkMode(e.target.checked);
    showToast(e.target.checked ? '🌙 Dark mode on' : '☀️ Light mode on');
});
fontSizeSelect.addEventListener('change', e => {
    applyFontSize(e.target.value);
    showToast('Font size: ' + e.target.value);
});
timestampToggle.addEventListener('change', e => {
    applyTimestamps(e.target.checked);
    showToast('Timestamps ' + (e.target.checked ? 'on' : 'off'));
});

// ============================================
// CLEAR CHAT
// ============================================
clearChatBtn.addEventListener('click', () => confirmModal.classList.add('open'));
confirmCancel.addEventListener('click', () => confirmModal.classList.remove('open'));
confirmModal.addEventListener('click', e => {
    if (e.target === confirmModal) confirmModal.classList.remove('open');
});

confirmClear.addEventListener('click', () => {
    confirmModal.classList.remove('open');
    createNewChat();
    showToast('Chat cleared');
});

// ============================================
// SHARE
// ============================================
shareBtn.addEventListener('click', () => {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(() => showToast('Link copied!'));
    } else {
        showToast('Copy not supported');
    }
});

// ============================================
// VOICE
// ============================================
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart  = () => { isRecording = true;  voiceBtn.classList.add('recording'); showToast('🎙 Listening…'); };
    recognition.onend    = () => { isRecording = false; voiceBtn.classList.remove('recording'); };
    recognition.onerror  = () => showToast('Voice error');
    recognition.onresult = e => {
        messageInput.value = e.results[0][0].transcript;
        messageInput.dispatchEvent(new Event('input'));
        showToast('Voice captured!');
    };
}

voiceBtn.addEventListener('click', () => {
    if (!recognition) { showToast('Voice not supported'); return; }
    isRecording ? recognition.stop() : recognition.start();
});

// ============================================
// SIMPLE MARKDOWN RENDERER
// ============================================
function escHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function renderMarkdown(text) {
    // Extract and protect code blocks
    const codeBlocks = [];
    text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
        const idx = codeBlocks.length;
        codeBlocks.push({ lang: lang || 'text', code: code.trimEnd() });
        return `\x00CODEBLOCK${idx}\x00`;
    });

    // Escape HTML in non-code parts
    text = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    // Headings
    text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    text = text.replace(/^## (.+)$/gm,  '<h2>$1</h2>');
    text = text.replace(/^# (.+)$/gm,   '<h1>$1</h1>');

    // Bold + italic combos
    text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>');
    text = text.replace(/\*(.+?)\*/g,          '<em>$1</em>');

    // Blockquote
    text = text.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');

    // Unordered lists
    text = text.replace(/((?:^[-*] .+\n?)+)/gm, match => {
        const items = match.trim().split('\n')
            .map(l => `<li>${l.replace(/^[-*] /, '')}</li>`).join('');
        return `<ul>${items}</ul>`;
    });

    // Ordered lists
    text = text.replace(/((?:^\d+\. .+\n?)+)/gm, match => {
        const items = match.trim().split('\n')
            .map(l => `<li>${l.replace(/^\d+\. /, '')}</li>`).join('');
        return `<ol>${items}</ol>`;
    });

    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // Paragraphs
    text = text.replace(/\n\n+/g, '\n\n');
    const paras = text.split('\n\n');
    text = paras.map(p => {
        p = p.trim();
        if (!p) return '';
        if (/^<(h[1-3]|ul|ol|blockquote|p)/.test(p)) return p;
        return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    // Restore code blocks
    text = text.replace(/\x00CODEBLOCK(\d+)\x00/g, (_, idx) => {
        const { lang, code } = codeBlocks[parseInt(idx)];
        const highlighted = highlightCode(code, lang);
        return `<div class="code-block">
            <div class="code-header">
                <span class="code-lang">${escHtml(lang)}</span>
                <button class="code-copy-btn" onclick="copyCode(this)">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy
                </button>
            </div>
            <pre><code>${highlighted}</code></pre>
        </div>`;
    });

    return text;
}

// Basic syntax highlighter
function highlightCode(code, lang) {
    code = escHtml(code);
    const rules = [
        { re: /(#.*)$/gm,                        cls: 'tok-comment' },
        { re: /(\/\/.*)$/gm,                     cls: 'tok-comment' },
        { re: /(\/\*[\s\S]*?\*\/)/g,             cls: 'tok-comment' },
        { re: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, cls: 'tok-string' },
        { re: /\b(\d+\.?\d*)\b/g,               cls: 'tok-number' },
        { re: /\b(def|class|import|from|return|if|elif|else|for|while|in|not|and|or|True|False|None|pass|break|continue|try|except|finally|with|as|lambda|yield|async|await|function|const|let|var|new|this|typeof|instanceof|null|undefined|true|false|void|public|private|protected|static|int|str|float|bool|list|dict|tuple|set|SELECT|FROM|WHERE|JOIN|INSERT|UPDATE|DELETE|CREATE|TABLE|INDEX|ON|AND|OR|NOT|IN|IS|NULL|GROUP|BY|ORDER|HAVING|LIMIT)\b/g, cls: 'tok-keyword' },
        { re: /\b([a-zA-Z_]\w*)\s*(?=\()/g,    cls: 'tok-function' },
        { re: /\b([A-Z][a-zA-Z0-9_]*)\b/g,      cls: 'tok-class' },
    ];

    let tagged = code;
    rules.forEach(({ re, cls }) => {
        tagged = tagged.replace(re, (m, g1) => {
            const content = g1 || m;
            return `<span class="${cls}">${content}</span>`;
        });
    });

    return tagged;
}

// Copy code button
window.copyCode = function(btn) {
    const code = btn.closest('.code-block').querySelector('pre code').textContent;
    if (!navigator.clipboard) { showToast('Copy not supported'); return; }
    navigator.clipboard.writeText(code).then(() => {
        btn.classList.add('copied');
        btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
        setTimeout(() => {
            btn.classList.remove('copied');
            btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
        }, 2000);
    });
};

// ============================================
// HISTORY
// ============================================
function addHistoryItem(chatId, title) {
    document.querySelectorAll('.history-item').forEach(el => el.classList.remove('active'));
    const div = document.createElement('div');
    div.className = 'history-item active';
    div.textContent = title;
    div.title = title;
    div.onclick = () => loadChat(chatId, div);
    historyList.prepend(div);
    return div;
}

// ============================================
// WELCOME SCREEN
// ============================================
function renderWelcome() {
    chatMessages.innerHTML = '';
    const welcome = document.createElement('div');
    welcome.className = 'welcome';
    welcome.id = 'welcomeScreen';
    welcome.innerHTML = `
        <div class="welcome-glyph">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
        </div>
        <h1 class="welcome-title">What can I help you learn?</h1>
        <p class="welcome-sub">Ask me anything about Computer Science &amp; Technology</p>
        <div class="chips-grid">
            <button class="chip" data-prompt="Explain Object-Oriented Programming with real-world examples including classes, inheritance, and polymorphism">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></div>
                <div class="chip-text"><div class="chip-title">OOP Concepts</div><div class="chip-desc">Classes, inheritance &amp; polymorphism</div></div>
            </button>
            <button class="chip" data-prompt="Create 10 quiz questions with answers on Arrays, Linked Lists, Stacks, Queues, Trees and Graphs">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg></div>
                <div class="chip-text"><div class="chip-title">Data Structures Quiz</div><div class="chip-desc">Arrays, trees &amp; linked lists</div></div>
            </button>
            <button class="chip" data-prompt="Help me create a detailed lesson plan for teaching SQL and Relational Databases to beginners">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg></div>
                <div class="chip-text"><div class="chip-title">Database Lesson Plan</div><div class="chip-desc">SQL, schemas &amp; normalization</div></div>
            </button>
            <button class="chip" data-prompt="Explain cybersecurity fundamentals: common threats, attack types, and best practices for students">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
                <div class="chip-text"><div class="chip-title">Cybersecurity Basics</div><div class="chip-desc">Threats, safety &amp; best practices</div></div>
            </button>
        </div>`;

    chatMessages.appendChild(welcome);

    welcome.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            if (isStreaming) return;
            messageInput.value = chip.dataset.prompt;
            messageInput.dispatchEvent(new Event('input'));
            sendMessage();
        });
    });
}

// ============================================
// ADD USER MESSAGE
// ============================================
function addUserMsg(text) {
    document.getElementById('welcomeScreen')?.remove();

    const row = document.createElement('div');
    row.className = 'msg-row user';

    const ava = document.createElement('div');
    ava.className = 'msg-ava user-ava-msg';
    ava.textContent = 'AK';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const span = document.createElement('span');
    span.className = 'bubble-text';
    span.textContent = text;
    bubble.appendChild(span);

    if (showTimestamps) {
        const time = document.createElement('span');
        time.className = 'msg-time';
        time.textContent = getTime();
        bubble.appendChild(time);
    }

    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    actions.innerHTML = `
        <button class="msg-action-btn" title="Copy message" onclick="copyMsgText(this)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>`;

    row.appendChild(bubble);
    row.appendChild(ava);
    row.appendChild(actions);
    chatMessages.appendChild(row);
    scrollBottom(true);
}

// ============================================
// ADD AI MESSAGE (static / from history)
// ============================================
function addAIMsg(text) {
    document.getElementById('welcomeScreen')?.remove();

    const row = document.createElement('div');
    row.className = 'msg-row ai';

    const ava = document.createElement('div');
    ava.className = 'msg-ava ai-ava';
    ava.textContent = 'AI';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = renderMarkdown(text);

    if (showTimestamps) {
        const time = document.createElement('span');
        time.className = 'msg-time';
        time.textContent = getTime();
        bubble.appendChild(time);
    }

    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    actions.innerHTML = `
        <button class="msg-action-btn" title="Copy message" onclick="copyMsgText(this)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>`;

    row.appendChild(ava);
    row.appendChild(bubble);
    row.appendChild(actions);
    chatMessages.appendChild(row);
    scrollBottom();
    return row;
}

// Copy message text
window.copyMsgText = function(btn) {
    const row    = btn.closest('.msg-row');
    const bubble = row.querySelector('.msg-bubble');
    const text   = bubble.innerText || bubble.textContent;
    if (!navigator.clipboard) { showToast('Copy not supported'); return; }
    navigator.clipboard.writeText(text).then(() => showToast('Copied!'));
};

// ============================================
// TYPING ROW
// ============================================
function addTypingRow() {
    document.getElementById('welcomeScreen')?.remove();
    const row = document.createElement('div');
    row.className = 'msg-row ai';
    row.id = 'typingRow';

    const ava = document.createElement('div');
    ava.className = 'msg-ava ai-ava';
    ava.textContent = 'AI';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';

    row.appendChild(ava);
    row.appendChild(bubble);
    chatMessages.appendChild(row);
    scrollBottom(true);
}

function removeTypingRow() {
    document.getElementById('typingRow')?.remove();
}

// ============================================
// STREAMING ROW
// ============================================
function createStreamingRow() {
    document.getElementById('welcomeScreen')?.remove();

    const row = document.createElement('div');
    row.className = 'msg-row ai';

    const ava = document.createElement('div');
    ava.className = 'msg-ava ai-ava';
    ava.textContent = 'AI';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    // Use a <p> with a raw textNode + cursor — keeps tokens inline
    const p = document.createElement('p');
    p.style.cssText = 'margin:0; white-space:pre-wrap; word-break:break-word; line-height:1.75;';

    const textNode = document.createTextNode('');
    const cursor   = document.createElement('span');
    cursor.className = 'stream-cursor';

    p.appendChild(textNode);
    p.appendChild(cursor);
    bubble.appendChild(p);
    row.appendChild(ava);
    row.appendChild(bubble);
    chatMessages.appendChild(row);
    scrollBottom(true);

    return {
        textNode,
        cursor,
        bubble,
        // Called when stream ends — render full markdown
        finalize(fullText) {
            cursor.remove();
            bubble.innerHTML = renderMarkdown(fullText);

            if (showTimestamps) {
                const time = document.createElement('span');
                time.className = 'msg-time';
                time.textContent = getTime();
                bubble.appendChild(time);
            }

            const actions = document.createElement('div');
            actions.className = 'msg-actions';
            actions.innerHTML = `
                <button class="msg-action-btn" title="Copy message" onclick="copyMsgText(this)">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </button>`;
            row.appendChild(actions);
        }
    };
}

// ============================================
// REGENERATE BUTTON
// ============================================
function addRegenRow() {
    document.getElementById('regenRow')?.remove();

    const div = document.createElement('div');
    div.className = 'regen-row';
    div.id = 'regenRow';
    div.innerHTML = `
        <button class="regen-btn" id="regenBtn">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3"/></svg>
            Regenerate response
        </button>`;

    div.querySelector('#regenBtn').addEventListener('click', () => {
        if (isStreaming || !lastUserMsg) return;
        div.remove();
        const aiRows = chatMessages.querySelectorAll('.msg-row.ai');
        if (aiRows.length) aiRows[aiRows.length - 1].remove();
        streamResponse(lastUserMsg);
    });

    chatMessages.appendChild(div);
    scrollBottom();
}

// ============================================
// API: NEW CHAT
// ============================================
async function createNewChat() {
    try {
        const res  = await fetch('/api/new-chat', { method: 'POST' });
        const data = await res.json();
        currentChatId = data.chat_id;
        renderWelcome();
        chatTitle.textContent = 'New Chat';
        addHistoryItem(currentChatId, 'New Chat');
        document.getElementById('regenRow')?.remove();
        showToast('New chat started');
    } catch (err) {
        showToast('Failed to create chat');
        console.error(err);
    }
}

// ============================================
// API: STREAM RESPONSE  ← KEY FIX HERE
// ============================================
async function streamResponse(message) {
    isStreaming  = true;
    sendBtn.disabled = true;

    addTypingRow();

    try {
        const res = await fetch('/api/send-message-stream', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ message, chat_id: currentChatId })
        });

        if (!res.ok) throw new Error('Server error ' + res.status);

        removeTypingRow();
        const streaming = createStreamingRow();

        const reader  = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer   = '';
        let fullText = '';
        let done_streaming = false;

        while (!done_streaming) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop(); // keep incomplete last line

            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const chunk = line.slice(6);

                if (chunk === '[DONE]') {
                    done_streaming = true;
                    break;
                }
                if (chunk.startsWith('[ERROR]')) {
                    fullText = 'Sorry, an error occurred. Please try again.';
                    done_streaming = true;
                    break;
                }

                // ✅ Decode escaped newlines from the server
                const decoded = chunk.replace(/\\n/g, '\n').replace(/\\\\/g, '\\');
                fullText += decoded;
                streaming.textNode.data = fullText;
                scrollBottom();
            }
        }

        streaming.finalize(fullText);
        addRegenRow();
        scrollBottom();

    } catch (err) {
        removeTypingRow();
        addAIMsg('Sorry, I encountered a connection error. Please try again.');
        showToast('Connection error');
        console.error(err);
    } finally {
        isStreaming = false;
        sendBtn.disabled = messageInput.value.trim() === '';
        messageInput.focus();
    }
}

// ============================================
// API: SEND MESSAGE
// ============================================
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || !currentChatId || isStreaming) return;

    lastUserMsg = text;
    messageInput.value = '';
    messageInput.style.height = 'auto';
    charCount.textContent = '';
    sendBtn.disabled = true;

    document.getElementById('regenRow')?.remove();
    addUserMsg(text);

    // Update sidebar title
    const preview = text.substring(0, 42) + (text.length > 42 ? '…' : '');
    const items = document.querySelectorAll('.history-item');
    if (items.length) { items[0].textContent = preview; items[0].title = preview; }
    chatTitle.textContent = preview;

    await streamResponse(text);
}

// ============================================
// API: LOAD HISTORY
// ============================================
async function loadChat(chatId, element) {
    if (isStreaming) return;
    currentChatId = chatId;
    document.querySelectorAll('.history-item').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');
    chatMessages.innerHTML = '';

    try {
        const res  = await fetch('/api/chat-history/' + chatId);
        const data = await res.json();
        if (data.success && data.history.length > 0) {
            data.history.forEach(msg =>
                msg.role === 'user' ? addUserMsg(msg.content) : addAIMsg(msg.content)
            );
            const first = data.history[0].content;
            chatTitle.textContent = first.substring(0, 42) + (first.length > 42 ? '…' : '');
            addRegenRow();
        } else {
            renderWelcome();
            chatTitle.textContent = 'New Chat';
        }
    } catch (err) {
        showToast('Failed to load chat');
        console.error(err);
    }
}

// ============================================
// FILE UPLOAD
// ============================================
attachBtn.addEventListener('click',     () => fileInput.click());
uploadFileBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    showToast('Uploading…');
    const form = new FormData();
    form.append('file', file);
    try {
        const res  = await fetch('/api/upload-file', { method: 'POST', body: form });
        const data = await res.json();
        showToast(data.success ? `✓ ${file.name} uploaded` : 'Upload failed');
    } catch {
        showToast('Upload failed');
    } finally {
        fileInput.value = '';
    }
});

// ============================================
// SEND EVENTS
// ============================================
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled) sendMessage();
    }
});
newChatBtn.addEventListener('click', createNewChat);

// ============================================
// INIT
// ============================================
createNewChat();
messageInput.focus();

