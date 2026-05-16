const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

module.exports = {
    execute: async (sock, msg, sender, query) => {
        await sock.sendMessage(sender, { text: `🎬 Searching for: *${query}*\n⏳ Please wait...` });

        try {
            const tempDir = path.join(__dirname, '..', 'temp');
            if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

            const outputFile = path.join(tempDir, `video_${Date.now()}`);

            // Use yt-dlp to search and download video (max 720p, max 50MB)
            const command = `yt-dlp -f "best[height<=720][filesize<50M]/best[height<=720]" -o "${outputFile}.%(ext)s" "ytsearch1:${query}" --no-playlist --merge-output-format mp4`;

            exec(command, { timeout: 180000 }, async (error, stdout, stderr) => {
                if (error) {
                    console.error('Video download error:', error.message);
                    await sock.sendMessage(sender, { text: '❌ Failed to download video. Please try a different query.' });
                    return;
                }

                // Find the downloaded file
                const files = fs.readdirSync(tempDir).filter(f => f.startsWith(`video_`) && (f.endsWith('.mp4') || f.endsWith('.webm')));
                const downloadedFile = files.sort().pop();

                if (!downloadedFile) {
                    await sock.sendMessage(sender, { text: '❌ Could not find the downloaded file. Please try again.' });
                    return;
                }

                const filePath = path.join(tempDir, downloadedFile);
                const stats = fs.statSync(filePath);

                // Check file size (WhatsApp limit ~64MB, we use 50MB to be safe)
                if (stats.size > 50 * 1024 * 1024) {
                    await sock.sendMessage(sender, { text: '❌ Video is too large to send via WhatsApp. Try a shorter video.' });
                    try { fs.unlinkSync(filePath); } catch (e) {}
                    return;
                }

                const fileBuffer = fs.readFileSync(filePath);

                // Get title from yt-dlp
                exec(`yt-dlp --get-title "ytsearch1:${query}" --no-playlist`, async (err, title) => {
                    const videoTitle = title ? title.trim() : query;

                    await sock.sendMessage(sender, {
                        video: fileBuffer,
                        mimetype: 'video/mp4',
                        fileName: `${videoTitle}.mp4`,
                        caption: `🎬 *${videoTitle}*\n\n👑 Queen Lara`
                    });

                    // Cleanup
                    try { fs.unlinkSync(filePath); } catch (e) {}
                });
            });
        } catch (err) {
            console.error('Video command error:', err);
            await sock.sendMessage(sender, { text: '❌ An error occurred while downloading the video.' });
        }
    }
};
