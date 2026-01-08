// SilentTalk - Two-Way Emoji & Color Communication
// Strict visual language: emojis form sentences, colors set emotion, receiver replies with predefined options.

// ========================================
// FIXED DICTIONARIES
// ========================================
const WHO_EMOJIS = ['👤', '👥', '👉', '👶', '🧓'];
const WHAT_EMOJIS = ['🆘', '🚶', '⏸️', '🍽️', '🚑'];
const EXTRA_EMOJIS = ['📍', '🕒', '🏠', '🌧️', '🔁'];

// English mappings ONLY for demo mode
const WHO_MEANINGS = {
    '👤': 'me',
    '👥': 'us',
    '👉': 'you',
    '👶': 'child',
    '🧓': 'elder'
};

const WHAT_MEANINGS = {
    '🆘': 'need help',
    '🚶': 'walking',
    '⏸️': 'stop / pause',
    '🍽️': 'food',
    '🚑': 'ambulance'
};

const EXTRA_MEANINGS = {
    '📍': 'here',
    '🕒': 'now / soon',
    '🏠': 'home',
    '🌧️': 'outside / rain',
    '🔁': 'again'
};

const EMOTIONS = {
    panic: { color: '#ef4444', label: 'Panic' },
    urgent: { color: '#fb923c', label: 'Urgent' },
    concern: { color: '#facc15', label: 'Concern' },
    calm: { color: '#60a5fa', label: 'Calm' },
    normal: { color: '#22c55e', label: 'Normal' }
};

// Receiver reply options
const REPLY_OPTIONS = {
    understood: { icon: '✅', text: 'I understand', tone: 'success' },
    help: { icon: '🕒', text: 'Help is coming', tone: 'pending' },
    repeat: { icon: '❓', text: 'Please repeat', tone: 'error' },
    cannot: { icon: '❌', text: 'I cannot help', tone: 'error' }
};

// ========================================
// STATE
// ========================================
const state = {
    sentence: {
        who: null,
        what: null,
        extra: null
    },
    emotion: null,        // key from EMOTIONS

    // Flow
    messageSent: false,
    messageAnswered: false,
    receiverReply: null,  // key from REPLY_OPTIONS

    // Modes
    demoMode: false
};

// ========================================
// DOM ELEMENTS
// ========================================
const el = {
    demoToggle: document.getElementById('demoToggle'),
    senderPanel: document.getElementById('senderPanel'),
    receiverPanel: document.getElementById('receiverPanel'),
    senderSequence: document.getElementById('senderSequence'),
    senderClear: document.getElementById('senderClear'),
    senderSend: document.getElementById('senderSend'),
    senderStatus: document.getElementById('senderStatus'),
    senderReplyBox: document.getElementById('senderReplyBox'),
    senderReplySection: document.getElementById('senderReplySection'),
    receiverSequence: document.getElementById('receiverSequence'),
    receiverEmotionView: document.getElementById('receiverEmotionView'),
    translationDisplay: document.getElementById('translationDisplay'),
    translationText: document.getElementById('translationText'),
    replyPanel: document.getElementById('replyPanel'),
    receiverStatus: document.getElementById('receiverStatus'),
    feedbackOverlay: document.getElementById('feedbackOverlay'),
    feedbackMessage: document.getElementById('feedbackMessage'),
    emotionRow: document.getElementById('emotionRow')
};

// ========================================
// HELPERS
// ========================================
function currentSentenceOrder() {
    const order = [];
    if (state.sentence.who) order.push('who');
    if (state.sentence.what) order.push('what');
    if (state.sentence.extra) order.push('extra');
    return order;
}

function requiredNextRole() {
    if (!state.sentence.who) return 'who';
    if (!state.sentence.what) return 'what';
    if (!state.sentence.extra) return 'extra';
    return null;
}

function shakePanel(panel) {
    panel.classList.add('shake-error');
    setTimeout(() => panel.classList.remove('shake-error'), 500);
}

function showStatus(target, message, tone) {
    target.textContent = message || '';
    target.className = 'status-display';
    if (tone) target.classList.add(tone);
}

function renderSenderSentence() {
    const container = el.senderSequence;
    container.innerHTML = '';
    const parts = [];
    if (state.sentence.who) parts.push(state.sentence.who);
    if (state.sentence.what) parts.push(state.sentence.what);
    if (state.sentence.extra) parts.push(state.sentence.extra);
    if (!parts.length) {
        container.innerHTML = '<span class="empty-message">Tap symbols to build</span>';
        return;
    }
    parts.forEach(e => {
        const span = document.createElement('span');
        span.className = 'sequence-symbol';
        span.textContent = e;
        container.appendChild(span);
    });
}

function renderReceiverSentence() {
    const container = el.receiverSequence;
    container.innerHTML = '';
    const parts = [];
    if (state.sentence.who) parts.push(state.sentence.who);
    if (state.sentence.what) parts.push(state.sentence.what);
    if (state.sentence.extra) parts.push(state.sentence.extra);
    if (!parts.length) {
        container.innerHTML = '<span class="empty-message">Waiting...</span>';
        return;
    }
    parts.forEach(e => {
        const span = document.createElement('span');
        span.className = 'sequence-symbol';
        span.textContent = e;
        container.appendChild(span);
    });
}

function renderEmotionViews() {
    // Sender background hint
    Object.values(EMOTIONS).forEach(() => {}); // just to keep mapping referenced

    el.receiverEmotionView.innerHTML = '';
    if (!state.emotion) {
        el.receiverEmotionView.innerHTML = '<span class="empty-message">No emotion</span>';
        return;
    }
    const def = EMOTIONS[state.emotion];
    const chip = document.createElement('div');
    chip.style.background = def.color;
    chip.style.width = '100%';
    chip.style.height = '24px';
    chip.style.borderRadius = '999px';
    chip.style.boxShadow = '0 0 16px rgba(0,0,0,0.6)';
    if (state.demoMode) {
        chip.title = def.label;
    }
    el.receiverEmotionView.appendChild(chip);
}

function renderTranslation() {
    const translation = translateSentence();
    el.translationText.innerHTML = '';
    
    if (!state.messageSent || !translation || translation === '-') {
        el.translationText.innerHTML = '<span class="empty-message">Waiting for message...</span>';
        return;
    }

    // Format translation with emotion context
    let formatted = translation;
    if (state.emotion) {
        const emotionLabel = EMOTIONS[state.emotion].label;
        formatted = `${emotionLabel.toUpperCase()}: ${translation}`;
    }
    
    // Capitalize first letter
    formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    
    const textEl = document.createElement('div');
    textEl.className = 'translation-content';
    textEl.textContent = formatted;
    el.translationText.appendChild(textEl);
}

function translateSentence() {
    const w = state.sentence.who ? WHO_MEANINGS[state.sentence.who] : null;
    const a = state.sentence.what ? WHAT_MEANINGS[state.sentence.what] : null;
    const x = state.sentence.extra ? EXTRA_MEANINGS[state.sentence.extra] : null;
    
    if (!w || !a) return '-';
    
    // Build natural sentence
    let sentence = '';
    if (a === 'need help') {
        sentence = `${w} need help`;
        if (x) {
            if (x === 'here') sentence += ' here';
            else if (x === 'now / soon') sentence += ' now';
            else if (x === 'home') sentence += ' at home';
            else sentence += ` ${x}`;
        }
    } else {
        const parts = [];
        if (w) parts.push(w);
        if (a) parts.push(a);
        if (x) parts.push(x);
        sentence = parts.join(' ');
    }
    
    return sentence || '-';
}

function showFeedback(type) {
    el.feedbackOverlay.classList.add('active');
    el.feedbackMessage.className = `feedback-message ${type}`;
    el.feedbackMessage.textContent = type === 'understood' ? '✓' : '✗';
    setTimeout(() => el.feedbackOverlay.classList.remove('active'), 1200);
}

// ========================================
// EVENT HANDLERS
// ========================================
function handleEmojiClick(role, emoji) {
    // Disable input while waiting for reply
    if (state.messageSent && !state.messageAnswered) {
        showStatus(el.senderStatus, 'Waiting for reply...', 'pending');
        return;
    }

    const expected = requiredNextRole();
    if (role !== expected) {
        // invalid order → red shake
        showStatus(el.senderStatus, 'Order: WHO → WHAT → EXTRA', 'error');
        shakePanel(el.senderPanel);
        return;
    }

    state.sentence[role] = emoji;
    renderSenderSentence();
    showStatus(el.senderStatus, '', '');
}

function handleEmotionClick(key, buttonEl) {
    // Disable input while waiting for reply
    if (state.messageSent && !state.messageAnswered) return;
    
    state.emotion = key;
    // visual select
    document.querySelectorAll('.emotion-dot').forEach(b => b.classList.remove('selected'));
    buttonEl.classList.add('selected');
}

function clearMessage() {
    state.sentence = { who: null, what: null, extra: null };
    state.emotion = null;
    state.messageSent = false;
    state.messageAnswered = false;
    state.receiverReply = null;

    // reset UI
    renderSenderSentence();
    renderReceiverSentence();
    renderEmotionViews();
    renderTranslation();
    renderSenderReply();
    document.querySelectorAll('.emotion-dot').forEach(b => b.classList.remove('selected'));
    el.replyPanel.classList.remove('active');
    showStatus(el.senderStatus, '', '');
    showStatus(el.receiverStatus, '', '');
    
    // Re-enable sender input
    enableSenderInput(true);
}

function sendMessage() {
    // Require WHO and WHAT for a valid sentence
    if (!state.sentence.who || !state.sentence.what) {
        showStatus(el.senderStatus, 'Need WHO & WHAT', 'error');
        shakePanel(el.senderPanel);
        return;
    }

    state.messageSent = true;
    state.messageAnswered = false;
    state.receiverReply = null;
    
    // Update receiver view
    renderReceiverSentence();
    renderEmotionViews();
    renderTranslation();
    el.replyPanel.classList.add('active');
    
    // Update sender view
    renderSenderReply();
    showStatus(el.senderStatus, 'Sent · waiting for reply', 'pending');
    showStatus(el.receiverStatus, 'Choose a reply', 'pending');
    
    // Disable sender input
    enableSenderInput(false);
}

function renderSenderReply() {
    el.senderReplyBox.innerHTML = '';
    
    if (!state.receiverReply) {
        if (state.messageSent && !state.messageAnswered) {
            el.senderReplyBox.innerHTML = '<span class="empty-message">Waiting for reply...</span>';
            el.senderReplySection.style.display = 'block';
        } else {
            el.senderReplySection.style.display = 'none';
        }
        return;
    }
    
    const replyDef = REPLY_OPTIONS[state.receiverReply];
    const replyEl = document.createElement('div');
    replyEl.className = `sender-reply-item sender-reply-${replyDef.tone}`;
    replyEl.innerHTML = `
        <span class="sender-reply-icon">${replyDef.icon}</span>
        <span class="sender-reply-text">${replyDef.text}</span>
    `;
    el.senderReplyBox.appendChild(replyEl);
    el.senderReplySection.style.display = 'block';
    
    // Pulse animation
    el.senderReplyBox.classList.add('pulse-reply');
    setTimeout(() => {
        el.senderReplyBox.classList.remove('pulse-reply');
    }, 1000);
}

function enableSenderInput(enabled) {
    document.querySelectorAll('.symbol-btn').forEach(btn => {
        btn.disabled = !enabled;
        btn.style.opacity = enabled ? '1' : '0.5';
        btn.style.cursor = enabled ? 'pointer' : 'not-allowed';
    });
    document.querySelectorAll('.emotion-dot').forEach(btn => {
        btn.disabled = !enabled;
        btn.style.opacity = enabled ? '1' : '0.5';
        btn.style.cursor = enabled ? 'pointer' : 'not-allowed';
    });
    el.senderSend.disabled = !enabled;
    el.senderSend.style.opacity = enabled ? '1' : '0.5';
    el.senderSend.style.cursor = enabled ? 'pointer' : 'not-allowed';
}

function handleReply(replyType) {
    if (!state.messageSent) {
        showStatus(el.receiverStatus, 'No message to reply to', 'error');
        return;
    }
    
    state.receiverReply = replyType;
    state.messageAnswered = true;
    
    const replyDef = REPLY_OPTIONS[replyType];
    
    // Update receiver status
    showStatus(el.receiverStatus, `Replied: ${replyDef.text}`, replyDef.tone);
    
    // Update sender view
    renderSenderReply();
    
    // Visual feedback
    if (replyType === 'understood') {
        showFeedback('understood');
        showStatus(el.senderStatus, 'Message understood', 'success');
        el.senderPanel.classList.add('pulse-success');
        setTimeout(() => {
            el.senderPanel.classList.remove('pulse-success');
        }, 1000);
    } else if (replyType === 'help') {
        showStatus(el.senderStatus, 'Help is coming', 'pending');
        el.senderPanel.classList.add('pulse-success');
        setTimeout(() => {
            el.senderPanel.classList.remove('pulse-success');
        }, 1000);
    } else {
        showFeedback('misunderstood');
        showStatus(el.senderStatus, replyDef.text, 'error');
        shakePanel(el.senderPanel);
    }
    
    // Re-enable sender input after reply
    enableSenderInput(true);
    
    // Hide reply panel after a delay
    setTimeout(() => {
        el.replyPanel.classList.remove('active');
    }, 2000);
}

function handleDemoToggle() {
    state.demoMode = !state.demoMode;
    el.demoToggle.classList.toggle('active', state.demoMode);
    el.demoToggle.querySelector('.demo-label').textContent = `Demo: ${state.demoMode ? 'ON' : 'OFF'}`;

    // Update titles for current state
    renderEmotionViews();
    renderAlertViews();
}

// ========================================
// INIT
// ========================================
function init() {
    // Emoji buttons
    document.querySelectorAll('.symbol-btn').forEach(btn => {
        const role = btn.getAttribute('data-role');
        const emoji = btn.getAttribute('data-emoji');
        btn.addEventListener('click', () => handleEmojiClick(role, emoji));
    });

    // Emotion buttons
    el.emotionRow.querySelectorAll('.emotion-dot').forEach(dot => {
        const key = dot.getAttribute('data-emotion');
        dot.addEventListener('click', () => handleEmotionClick(key, dot));
    });

    // Actions
    el.senderClear.addEventListener('click', clearMessage);
    el.senderSend.addEventListener('click', sendMessage);

    // Reply buttons
    document.querySelectorAll('.reply-btn').forEach(btn => {
        const replyType = btn.getAttribute('data-reply');
        btn.addEventListener('click', () => handleReply(replyType));
    });

    // Demo toggle
    el.demoToggle.addEventListener('click', handleDemoToggle);

    // Initial UI
    clearMessage();
    enableSenderInput(true);
    el.senderReplySection.style.display = 'none';
}

document.addEventListener('DOMContentLoaded', init);
