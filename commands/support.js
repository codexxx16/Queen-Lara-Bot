module.exports = {
    execute: async (sock, msg, sender, botInfo) => {
        const ownerNumber = botInfo.OWNER_NUMBER || 'Not configured';
        
        const supportText = `╔══════════════════════════════════════╗
║         📞 *SUPPORT* 📞             ║
╠══════════════════════════════════════╣
║                                      ║
║  👨‍💻 Developer: ${botInfo.DEVELOPER}   ║
║  📱 Number: ${ownerNumber}           ║
║  📦 Repo: ${botInfo.REPO_URL}        ║
║                                      ║
║  For issues or suggestions,          ║
║  contact the developer above.        ║
║                                      ║
╚══════════════════════════════════════╝

👑 Queen Lara`;

        await sock.sendMessage(sender, { text: supportText });
    }
};
