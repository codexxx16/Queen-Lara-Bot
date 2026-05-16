module.exports = {
    execute: async (sock, msg, sender, botInfo) => {
        const menuText = `╔══════════════════════════════════════╗
║         👑 *Queen Lara* 👑           ║
╠══════════════════════════════════════╣
║                                      ║
║  📛 Bot: ${botInfo.BOT_NAME}         ║
║  👨‍💻 Dev: ${botInfo.DEVELOPER}        ║
║  📦 Repo: ${botInfo.REPO_URL}        ║
║                                      ║
╠══════════════════════════════════════╣
║         📋 *COMMANDS*                ║
╠══════════════════════════════════════╣
║                                      ║
║  🎵 .song <name>                     ║
║     Download music                   ║
║                                      ║
║  🎬 .video <name>                    ║
║     Download video                   ║
║                                      ║
║  🖼️ .image <query>                   ║
║     Search & send image              ║
║                                      ║
║  🤖 .ai on                           ║
║     Activate Gemini AI chat          ║
║                                      ║
║  🔕 .ai off                          ║
║     Deactivate AI chat               ║
║                                      ║
║  📞 .support                         ║
║     Get owner contact                ║
║                                      ║
║  📋 .menu                            ║
║     Show this menu                   ║
║                                      ║
╚══════════════════════════════════════╝`;

        await sock.sendMessage(sender, { text: menuText });
    }
};
