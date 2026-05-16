const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

function initializeAI() {
    if (!process.env.GEMINI_API_KEY) {
        console.log('⚠️ GEMINI_API_KEY not set. AI features will not work.');
        return false;
    }
    
    if (!genAI) {
        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    }
    return true;
}

module.exports = {
    handleAiReply: async (sock, msg, sender, text) => {
        if (!initializeAI()) {
            await sock.sendMessage(sender, { text: '❌ AI is not configured. Please set GEMINI_API_KEY in your .env file.' });
            return;
        }

        try {
            const prompt = `You are Queen Lara, a friendly and helpful AI assistant on WhatsApp. You were created by CharlessDev. Respond naturally and helpfully to the following message. Keep responses concise and conversational (suitable for WhatsApp chat). Do not use markdown formatting.\n\nUser message: ${text}`;

            const result = await model.generateContent(prompt);
            const response = result.response.text();

            if (response) {
                await sock.sendMessage(sender, { text: response });
            } else {
                await sock.sendMessage(sender, { text: '🤔 I couldn\'t generate a response. Please try again.' });
            }
        } catch (err) {
            console.error('AI reply error:', err.message);
            
            if (err.message.includes('API_KEY')) {
                await sock.sendMessage(sender, { text: '❌ Invalid Gemini API key. Please check your .env configuration.' });
            } else {
                await sock.sendMessage(sender, { text: '❌ AI error. Please try again later.' });
            }
        }
    }
};
