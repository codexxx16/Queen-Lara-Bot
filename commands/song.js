const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

module.exports = {
    execute: async (sock, msg, sender, query) => {
        await sock.sendMessage(sender, { text: `🎵 Searching for: *${query}*\n⏳ Please wait...` });

        try {
            const tempDir = path.join(__dirname, '..', 'temp');
            if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

            const outputFile = path.join(tempDir, `song_${Date.now()}`);

            // Use yt-dlp to search and download audio
            const command = `yt-dlp -x --audio-format mp3 --audio-quality 128K -o "${outputFile}.%(ext)s" "ytsearch1:${query}" --no-playlist --max-filesize 50M`;

            exec(command, { timeout: 120000 }, async (error, stdout, stderr) => {
                if (error) {
                    console.error('Song download error:', error.message);
                    await sock.sendMessage(sender, { text: '❌ Failed to download song. Please try a different query.' });
                    return;
                }

                // Find the downloaded file
                const files = fs.readdirSync(tempDir).filter(f => f.startsWith(`song_`) && f.endsWith('.mp3'));
                const downloadedFile = files.sort().pop();

                if (!downloadedFile) {
                    await sock.sendMessage(sender, { text: '❌ Could not find the downloaded file. Please try again.' });
                    return;
                }

                const filePath = path.join(tempDir, downloadedFile);
                const fileBuffer = fs.readFileSync(filePath);

                // Get title from yt-dlp
                exec(`yt-dlp --get-title "ytsearch1:${query}" --no-playlist`, async (err, title) => {
                    const songTitle = title ? title.trim() : query;

                    await sock.sendMessage(sender, {
                        audio: fileBuffer,
                        mimetype: 'audio/mpeg',
                        fileName: `${songTitle}.mp3`
                    });

                    // Cleanup
                    try { fs.unlinkSync(filePath); } catch (e) {}
                });
            });
        } catch (err) {
            console.error('Song command error:', err);
            await sock.sendMessage(sender, { text: '❌ An error occurred while downloading the song.' });
        }
    }
};
