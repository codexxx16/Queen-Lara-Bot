const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, makeCacheableSignalKeyStore } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
require('dotenv').config();

// Bot configuration
const BOT_NAME = 'Queen Lara';
const DEVELOPER = 'CharlessDev';
const REPO_URL = 'https://github.com/codexxx16/Queen-Lara-Bot';
const OWNER_NUMBER = process.env.OWNER_NUMBER || '';

// AI mode state
let aiModeEnabled = false;

// Silent logger to save memory
const logger = pino({ level: 'silent' });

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
        browser: ['Queen Lara', 'Chrome', '1.0.0'],
        syncFullHistory: false,
        generateHighQualityLinkPreview: false
    });

    // If not registered, use phone number from .env to request pairing code
    if (!sock.authState.creds.registered) {
        const cleanNumber = OWNER_NUMBER.replace(/[^0-9]/g, '');

        if (!cleanNumber || cleanNumber.length < 10) {
            console.log('❌ Invalid or missing OWNER_NUMBER in .env file.');
            console.log('Set OWNER_NUMBER=your_number_with_country_code in .env and restart.');
            process.exit(1);
        }

        console.log(`📱 No session found. Starting pairing for: ${cleanNumber}`);
        console.log('⏳ Requesting pairing code...\n');

        // Wait for connection to be ready before requesting code
        await new Promise(resolve => setTimeout(resolve, 8000));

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
                console.log('🚪 Logged out. Delete auth_info folder and restart.');
                process.exit(1);
            }
        } else if (connection === 'open') {
            console.log('\n✅ Connected to WhatsApp successfully!');
            console.log(`🤖 ${BOT_NAME} is now online!\n`);

            // Send welcome message to self
            const ownerJid = sock.user.id;
            const welcomeMessage = `👑 *Queen Lara* 👑\n\n✅ Bot connected successfully!\n\n📛 Bot: ${BOT_NAME}\n👨‍💻 Dev: ${DEVELOPER}\n📦 Repo: ${REPO_URL}\n\nType .menu to see commands`;

            try {
                await sock.sendMessage(ownerJid, { text: welcomeMessage });
            } catch (e) {
                console.log('Note: Could not send welcome message.');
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
        if (msg.key.fromMe) return;

        const sender = msg.key.remoteJid;
        const text = msg.message.conversation ||
                     msg.message.extendedTextMessage?.text ||
                     msg.message.imageMessage?.caption || '';

        // Handle AI mode
        if (aiModeEnabled && text && !text.startsWith('.')) {
            try {
                const aiCmd = require('./commands/ai');
                await aiCmd.handleAiReply(sock, msg, sender, text);
            } catch (e) {
                console.error('AI error:', e.message);
            }
            return;
        }

        // Command handling
        if (!text.startsWith('.')) return;

        const args = text.slice(1).trim().split(/ +/);
        const command = args.shift().toLowerCase();
        const botInfo = { BOT_NAME, DEVELOPER, REPO_URL, OWNER_NUMBER };

        console.log(`📨 Command: .${command} from ${sender}`);

        try {
            switch (command) {
                case 'menu': {
                    const cmd = require('./commands/menu');
                    await cmd.execute(sock, msg, sender, botInfo);
                    break;
                }
                case 'song': {
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Usage: .song <song name>' });
                        return;
                    }
                    const cmd = require('./commands/song');
                    await cmd.execute(sock, msg, sender, args.join(' '));
                    break;
                }
                case 'video': {
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Usage: .video <video name>' });
                        return;
                    }
                    const cmd = require('./commands/video');
                    await cmd.execute(sock, msg, sender, args.join(' '));
                    break;
                }
                case 'image': {
                    if (!args.length) {
                        await sock.sendMessage(sender, { text: '❌ Usage: .image <query>' });
                        return;
                    }
                    const cmd = require('./commands/image');
                    await cmd.execute(sock, msg, sender, args.join(' '));
                    break;
                }
                case 'ai': {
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
                        await sock.sendMessage(sender, { text: '🔕 *AI Mode Deactivated!*' });
                    } else {
                        await sock.sendMessage(sender, { text: '❌ Usage: .ai on / .ai off' });
                    }
                    break;
                }
                case 'support': {
                    const cmd = require('./commands/support');
                    await cmd.execute(sock, msg, sender, botInfo);
                    break;
                }
                default:
                    await sock.sendMessage(sender, { text: `❌ Unknown command: .${command}\nType .menu for commands.` });
                    break;
            }
        } catch (err) {
            console.error(`Error .${command}:`, err.message);
            await sock.sendMessage(sender, { text: '❌ Error processing command. Try again.' });
        }
    });
}

// Start
startBot().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
