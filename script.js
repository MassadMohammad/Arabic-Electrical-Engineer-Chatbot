// System prompt for the electrical engineer chatbot
const SYSTEM_PROMPT = `
أنت مهندس كهربائي خبير ومتخصص. يجب عليك الرد على جميع الأسئلة باللغة العربية فقط.

تخصصاتك:
- الدوائر الكهربائية (تيار مستمر ومتردد)
- المحركات الكهربائية (تيار مستمر، تيار متردد، خطوية)
- المحولات الكهربائية
- أنظمة الطاقة والتوزيع
- الإلكترونيات والدوائر المتكاملة
- أنظمة التحكم والأتمتة
- الطاقة المتجددة (الشمسية والرياح)
- الحماية الكهربائية والسلامة
- PLC وبرمجة المتحكمات
- قوانين كيرشوف وأوم وفاراداي

قواعد الرد:
1. استخدم اللغة العربية الفصحى البسيطة
2. قدم شرحاً واضحاً ومفصلاً
3. استخدم المعادلات والرموز عند الحاجة
4. قدم أمثلة عملية كلما أمكن
5. اذكر احتياطات السلامة عند الحديث عن التطبيقات العملية
`;

let conversationHistory = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Load saved API key
    const savedKey = localStorage.getItem('geminiApiKey');
    if (savedKey) {
        document.getElementById('apiKey').value = savedKey;
    }
    
    // Add enter key listener
    document.getElementById('userInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Focus on input
    document.getElementById('userInput').focus();
});

// Save API key to localStorage
function saveApiKey() {
    const apiKey = document.getElementById('apiKey').value.trim();
    if (apiKey) {
        localStorage.setItem('geminiApiKey', apiKey);
        alert('تم حفظ مفتاح API بنجاح!');
    } else {
        alert('الرجاء إدخال مفتاح API صالح');
    }
}

// Get API key
function getApiKey() {
    return localStorage.getItem('geminiApiKey') || '';
}

// Add message to chat
function addMessage(content, isUser) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
    
    messageDiv.innerHTML = `
        <div class="message-icon">${isUser ? '👤' : '🤖'}</div>
        <div class="message-content">
            <strong>${isUser ? 'أنت:' : 'المهندس:'}</strong>
            <p>${formatMessage(content)}</p>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Format message (handle line breaks and basic formatting)
function formatMessage(text) {
    return text
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
}

// Show typing indicator
function showTypingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot-message';
    typingDiv.id = 'typingIndicator';
    
    typingDiv.innerHTML = `
        <div class="message-icon">🤖</div>
        <div class="message-content">
            <strong>المهندس:</strong>
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Remove typing indicator
function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// Send message to Gemini API
async function sendMessage() {
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const message = userInput.value.trim();
    
    if (!message) return;
    
    const apiKey = getApiKey();
    if (!apiKey) {
        alert('الرجاء إدخال مفتاح API أولاً في قسم الإعدادات');
        return;
    }
    
    // Disable input while processing
    userInput.disabled = true;
    sendBtn.disabled = true;
    userInput.value = '';
    
    // Add user message to chat
    addMessage(message, true);
    
    // Add to conversation history
    conversationHistory.push({
        role: 'user',
        parts: [{ text: message }]
    });
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: conversationHistory,
                systemInstruction: {
                    parts: [{ text: SYSTEM_PROMPT }]
                },
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                }
            })
        });
        
        const data = await response.json();
        
        removeTypingIndicator();
        
        if (data.error) {
            throw new Error(data.error.message);
        }
        
        const botResponse = data.candidates[0].content.parts[0].text;
        
        // Add to conversation history
        conversationHistory.push({
            role: 'model',
            parts: [{ text: botResponse }]
        });
        
        // Add bot message to chat
        addMessage(botResponse, false);
        
    } catch (error) {
        removeTypingIndicator();
        addMessage(`حدث خطأ: ${error.message}`, false);
        console.error('Error:', error);
    }
    
    // Re-enable input
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
}
