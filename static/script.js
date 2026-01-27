// =====================
// State
// =====================
let currentChatId = null;
let isRecording = false;
let recognition = null;

// =====================
// Elements
// =====================
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const voiceBtn = document.getElementById("voiceBtn");
const newChatBtn = document.getElementById("newChatBtn");
const uploadFileBtn = document.getElementById("uploadFileBtn");
const fileInput = document.getElementById("fileInput");
const chatMessages = document.getElementById("chatMessages");
const historyList = document.getElementById("historyList");
const notification = document.getElementById("notification");
const notificationText = document.getElementById("notificationText");
const chatTitle = document.getElementById("chatTitle");
const attachBtn = document.getElementById("attachBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettings = document.getElementById("closeSettings");
const loadingOverlay = document.getElementById("loadingOverlay");
const darkModeToggle = document.getElementById("darkModeToggle");
const fontSizeSelect = document.getElementById("fontSizeSelect");

// =====================
// Voice Recognition Setup
// =====================
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
        isRecording = true;
        voiceBtn.classList.add('recording');
        showNotification('Listening...');
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        messageInput.value = transcript;
        showNotification('Voice captured!');
    };

    recognition.onerror = (event) => {
        showNotification('Voice recognition error');
        console.error('Speech recognition error:', event.error);
    };

    recognition.onend = () => {
        isRecording = false;
        voiceBtn.classList.remove('recording');
    };
}

// =====================
// Utils
// =====================
function showNotification(msg) {
    notificationText.textContent = msg;
    notification.classList.add("show");
    setTimeout(() => notification.classList.remove("show"), 3000);
}

function showLoading(show = true) {
    if (show) {
        loadingOverlay.classList.add('show');
    } else {
        loadingOverlay.classList.remove('show');
    }
}

function addMessage(role, text) {
    const emptyState = chatMessages.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    const div = document.createElement("div");
    div.className = `message ${role}`;
    
    if (role === 'assistant') {
        const roleLabel = document.createElement("div");
        roleLabel.className = "message-role";
        roleLabel.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg> AI Teacher';
        div.appendChild(roleLabel);
    }
    
    const content = document.createElement("div");
    content.textContent = text;
    div.appendChild(content);
    
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addTyping() {
    const emptyState = chatMessages.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    const div = document.createElement("div");
    div.className = "message assistant typing";
    div.id = "typing";
    
    const roleLabel = document.createElement("div");
    roleLabel.className = "message-role";
    roleLabel.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg> AI Teacher';
    div.appendChild(roleLabel);
    
    const dots = document.createElement("div");
    dots.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    div.appendChild(dots);
    
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTyping() {
    const typing = document.getElementById("typing");
    if (typing) typing.remove();
}

// =====================
// API Calls
// =====================
async function createNewChat() {
    showLoading(true);
    try {
        const res = await fetch("/api/new-chat", { method: "POST" });
        const data = await res.json();
        currentChatId = data.chat_id;

        chatMessages.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                </div>
                <h2>Welcome to AI Teacher</h2>
                <p>Start a conversation to begin learning!</p>
                <div class="suggestion-chips">
                    <button class="chip" data-prompt="Help me create a lesson plan for algebra">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                        Create Lesson Plan
                    </button>
                    <button class="chip" data-prompt="Generate a grading rubric for essays">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
                        Grading Rubric
                    </button>
                    <button class="chip" data-prompt="Suggest classroom management techniques">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                        Classroom Tips
                    </button>
                    <button class="chip" data-prompt="Create quiz questions for my subject">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><circle cx="12" cy="18" r="1"></circle><path d="M12 11v3"></path></svg>
                        Quiz Generator
                    </button>
                </div>
            </div>
        `;
        
        // Add chip click handlers
        document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                messageInput.value = chip.getAttribute('data-prompt');
                sendMessage();
            });
        });
        
        chatTitle.textContent = "New Chat";
        addHistoryItem(currentChatId, "New Chat");
        showNotification("New chat started");
        lucide.createIcons(); // Re-initialize icons
    } catch (error) {
        showNotification("Failed to create chat");
        console.error(error);
    } finally {
        showLoading(false);
    }
}

async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || !currentChatId) return;

    addMessage("user", message);
    messageInput.value = "";
    addTyping();

    try {
        const res = await fetch("/api/send-message", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message: message,
                chat_id: currentChatId
            })
        });

        const data = await res.json();
        removeTyping();

        if (data.success) {
            addMessage("assistant", data.response);
            
            // Update chat title if first message
            const historyItems = document.querySelectorAll('.history-item');
            if (historyItems.length > 0) {
                const preview = message.substring(0, 35) + (message.length > 35 ? '...' : '');
                historyItems[0].textContent = preview;
                chatTitle.textContent = preview;
            }
        } else {
            addMessage("assistant", "Sorry, I encountered an error. Please try again.");
            showNotification("Failed to get response");
        }
    } catch (error) {
        removeTyping();
        addMessage("assistant", "Sorry, I encountered an error. Please try again.");
        showNotification("Network error");
        console.error(error);
    }
}

async function loadChat(chatId) {
    showLoading(true);
    chatMessages.innerHTML = "";
    currentChatId = chatId;
    
    // Update active state
    document.querySelectorAll('.history-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');

    try {
        const res = await fetch(`/api/chat-history/${chatId}`);
        const data = await res.json();

        if (data.success) {
            data.history.forEach(msg => {
                addMessage(msg.role === "user" ? "user" : "assistant", msg.content);
            });
            
            // Update title
            if (data.history.length > 0) {
                const firstMsg = data.history[0].content;
                const preview = firstMsg.substring(0, 35) + (firstMsg.length > 35 ? '...' : '');
                chatTitle.textContent = preview;
            }
        }
    } catch (error) {
        showNotification("Failed to load chat");
        console.error(error);
    } finally {
        showLoading(false);
    }
}

// =====================
// History UI
// =====================
function addHistoryItem(chatId, title) {
    const div = document.createElement("div");
    div.className = "history-item active";
    div.textContent = title;
    div.onclick = () => loadChat(chatId);
    
    // Remove active from others
    document.querySelectorAll('.history-item').forEach(item => {
        item.classList.remove('active');
    });
    
    historyList.prepend(div);
}

// =====================
// Settings Functions
// =====================
function applyDarkMode(enabled) {
    if (enabled) {
        document.body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'enabled');
    } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'disabled');
    }
}

function applyFontSize(size) {
    document.body.classList.remove('font-small', 'font-medium', 'font-large');
    document.body.classList.add(`font-${size}`);
    localStorage.setItem('fontSize', size);
}

// Load saved preferences
window.addEventListener('DOMContentLoaded', () => {
    // Load dark mode preference
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode === 'enabled') {
        darkModeToggle.checked = true;
        applyDarkMode(true);
    }
    
    // Load font size preference
    const savedFontSize = localStorage.getItem('fontSize') || 'medium';
    fontSizeSelect.value = savedFontSize;
    applyFontSize(savedFontSize);
});

// =====================
// Modal Handlers
// =====================
settingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('show');
    lucide.createIcons();
});

closeSettings.addEventListener('click', () => {
    settingsModal.classList.remove('show');
});

// Close modal on outside click
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        settingsModal.classList.remove('show');
    }
});

// Settings handlers
darkModeToggle.addEventListener('change', (e) => {
    applyDarkMode(e.target.checked);
    showNotification(`Dark mode ${e.target.checked ? 'enabled' : 'disabled'}`);
});

fontSizeSelect.addEventListener('change', (e) => {
    applyFontSize(e.target.value);
    showNotification(`Font size changed to ${e.target.value}`);
});

// =====================
// Voice Button
// =====================
voiceBtn.addEventListener("click", () => {
    if (!recognition) {
        showNotification("Voice input not supported in your browser");
        return;
    }

    if (isRecording) {
        recognition.stop();
    } else {
        recognition.start();
    }
});

// =====================
// File Upload
// =====================
attachBtn.addEventListener("click", () => fileInput.click());
uploadFileBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;

    showLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
        const res = await fetch("/api/upload-file", {
            method: "POST",
            body: formData
        });

        const data = await res.json();
        if (data.success) {
            showNotification(`${file.name} uploaded successfully`);
        } else {
            showNotification("Upload failed");
        }
    } catch (error) {
        showNotification("Upload failed");
        console.error(error);
    } finally {
        showLoading(false);
        fileInput.value = "";
    }
});

// =====================
// Events
// =====================
sendBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keypress", e => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

newChatBtn.addEventListener("click", createNewChat);

// =====================
// Init
// =====================
createNewChat();
messageInput.focus();

// Initialize Lucide icons
lucide.createIcons();