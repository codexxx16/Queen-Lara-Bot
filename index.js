const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, makeCacheableSignalKeyStore } = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');
const fs = require('fs');
require('dotenv').config();

// Import command handlers
const menuCmd = require('./commands/menu');
const songCmd = require('./commands/song');
const videoCmd = require('./commands/video');
const imageCmd = require('./commands/image');
const aiCmd = require('./commands/ai');
const supportCmd = require('./commands/support');

// Bot configuration
const BOT_NAME = 'Queen Lara';
const DEVELOPER = 'CharlessDev';
const REPO_URL = 'https://github.com/codexxx16/Queen-Lara-Bot';
const OWNER_NUMBER = process.env.OWNER_NUMBER || '';

// AI mode state
let aiModeEnabled = false;

// Logger
const logger = pino({ level: 'silent' });

// Readline interface for terminal input
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, resolve);
    });
}

async function startBot() {
    console.log('╔══════════════════════════════════════╗');
    console.log('║         👑 Queen Lara Bot 👑         ║');
    console.log('║       Developer: CharlessDev         ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');

    const { state, saveCreds } = await useMultiFileAuthState('./auth_info');

    const sock = makeWASocket({
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        printQRInTerminal: false,
        logger,
        browser: ['Queen Lara', 'Chrome', '1.0.0']
    });

    // If not registered, ask for phone number and use pairing code
    if (!sock.authState.creds.registered) {
        console.log('📱 No session found. Starting pairing process...\n');
        
        const phoneNumber = await question('Enter your WhatsApp number (with country code, e.g., 27xxxxxxxxx): ');
        const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');
        
        if (!cleanNumber || cleanNumber.length < 10) {
            console.log('❌ Invalid phone number. Please restart and try again.');
            process.exit(1);
        }

        console.log('\n⏳ Requesting pairing code...\n');
        
        // Small delay to ensure connection is ready
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        try {
            const code = await sock.requestPairingCode(cleanNumber);
            console.log('╔══════════════════════════════════════╗');
            console.log(`║  🔑 Pairing Code: ${code}          ║`);
            console.log('╠══════════════════════════════════════╣');
            console.log('║  Enter this code in WhatsApp:        ║');
            console.log('║  Settings > Linked Devices > Link    ║');
            console.log('║  a Device > Link with phone number   ║');
            console.log('╚══════════════════════════════════════╝');
            console.log('');
            console.log('⏳ Waiting for you to enter the code on WhatsApp...');
        } catch (err) {
            console.log('❌ Failed to request pairing code:', err.message);
            console.log('Please restart the bot and try again.');
            process.exit(1);
        }
    }

    // Connection update handler
    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === 'close') {
            const reason = lastDisconnect?.error?.output?.statusCode;
            console.log(`\n⚠️ Connection closed. Reason: ${reason}`);

            if (reason !== DisconnectReason.loggedOut) {
                console.log('🔄 Reconnecting...');
                startBot();
            } else {
                console.log('🚪 Logged out. Please delete auth_info folder and restart.');
                process.exit(1);
            }
        } else if (connection === 'open') {
            console.log('\n✅ Connected to WhatsApp successfully!');
            console.log(`🤖 ${BOT_NAME} is now online!\n`);

            // Send welcome message to self
            const ownerJid = sock.user.id;
            const welcomeMessage = `╔══════════════════════════════════════╗
║         👑 *Queen Lara* 👑           ║
╠══════════════════════════════════════╣
║                                      ║
║  ✅ Bot connected successfully!      ║
║                                      ║
║  📛 Bot: ${BOT_NAME}                 ║
║  👨‍💻 Dev: ${DEVELOPER}                ║
║  📦 Repo: ${REPO_URL}               ║
║                                      ║
║  Type .menu to see commands          ║
║                                      ║
╚══════════════════════════════════════╝`;

            try {
                await sock.sendMessage(ownerJid, { text: welcomeMessage });
            } catch (e) {
                console.log('Note: Could not send welcome message to self.');
            }
        }
    });

    // Save credentials on update
    sock.ev.on('creds.update', saveCreds);

    // Message handler
    sock.ev.on('messages.upsert', async (m) => {
        if (!m.messages || m.messages.length === 0) return;

        const msg = m.messages[0];
        if (!msg.message) return;
        if (msg.key.fromMe) return; // Don't respond to own messages

        const sender = msg.key.remoteJid;
        const text = msg.message.conversation || 
                     msg.message.extendedTextMessage?.text || 
                     msg.message.imageMessage?.caption || '';

        const botInfo = { BOT_NAME, DEVELOPER, REPO_URL, OWNER_NUMBER };

        // Handle AI mode - respond to all messages when enabled
        if (aiModeEnabled && text && !text.startsWith('.')) {
            await aiCmd.handleAiReply(sock, msg, sender, text);
            return;
        }

        // Command handling
        if (!text.startsWith('.')) return;

        const args = text.slice(1).trim().split(/ +/);
        const command = args.shift().toLowerCase();

        console.log(`📨 Command received: .${command} from ${sender}`);

        try {
            switch (command) {
                case 'menu':
                    await menuCmd.execute(sock, msg, sender, botInfo);
                    break;

                case 'song':
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Please provide a song name.\nUsage: .song <song name>' });
                        return;
                    }
                    await songCmd.execute(sock, msg, sender, args.join(' '));
                    break;

                case 'video':
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Please provide a video name.\nUsage: .video <video name>' });
                        return;
                    }
                    await videoCmd.execute(sock, msg, sender, args.join(' '));
                    break;

                case 'image':
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Please provide a search query.\nUsage: .image <query>' });
                        return;
                    }
                    await imageCmd.execute(sock, msg, sender, args.join(' '));
                    break;

                case 'ai':
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Usage: .ai on / .ai off' });
                        return;
                    }
                    const mode = args[0].toLowerCase();
                    if (mode === 'on') {
                        aiModeEnabled = true;
                        await sock.sendMessage(sender, { text: '🤖 *AI Mode Activated!*\nGemini will now respond to all messages.\nType .ai off to disable.' });
                    } else if (mode === 'off') {
                        aiModeEnabled = false;
                        await sock.sendMessage(sender, { text: '🔕 *AI Mode Deactivated!*\nGemini will no longer auto-reply.' });
                    } else {
                        await sock.sendMessage(sender, { text: '❌ Usage: .ai on / .ai off' });
                    }
                    break;

                case 'support':
                    await supportCmd.execute(sock, msg, sender, botInfo);
                    break;

                default:
                    await sock.sendMessage(sender, { text: `❌ Unknown command: .${command}\nType .menu to see available commands.` });
                    break;
            }
        } catch (err) {
            console.error(`Error handling command .${command}:`, err);
            await sock.sendMessage(sender, { text: '❌ An error occurred while processing your command. Please try again.' });
        }
    });
}

// Start the bot
startBot().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
