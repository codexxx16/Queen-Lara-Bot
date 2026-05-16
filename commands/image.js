const axios = require('axios');
const cheerio = require('cheerio');

module.exports = {
    execute: async (sock, msg, sender, query) => {
        await sock.sendMessage(sender, { text: `🖼️ Searching for: *${query}*\n⏳ Please wait...` });

        try {
            // Search Google Images
            const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=isch&safe=active`;
            
            const response = await axios.get(searchUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5'
                },
                timeout: 15000
            });

            const $ = cheerio.load(response.data);
            
            // Extract image URLs from the page
            const imageUrls = [];
            
            // Method 1: Look for image URLs in script tags
            $('script').each((i, el) => {
                const scriptContent = $(el).html();
                if (scriptContent) {
                    const matches = scriptContent.match(/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp)[^"'\s]*/gi);
                    if (matches) {
                        matches.forEach(url => {
                            if (!url.includes('google') && !url.includes('gstatic') && url.length < 500) {
                                imageUrls.push(url);
                            }
                        });
                    }
                }
            });

            // Method 2: Look for img tags with src
            $('img').each((i, el) => {
                const src = $(el).attr('src');
                if (src && src.startsWith('http') && !src.includes('google') && !src.includes('gstatic')) {
                    imageUrls.push(src);
                }
            });

            if (imageUrls.length === 0) {
                await sock.sendMessage(sender, { text: '❌ No images found for that query. Try a different search term.' });
                return;
            }

            // Pick a random image from the first 5 results
            const selectedUrl = imageUrls[Math.floor(Math.random() * Math.min(5, imageUrls.length))];

            // Download the image
            const imageResponse = await axios.get(selectedUrl, {
                responseType: 'arraybuffer',
                timeout: 15000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            const imageBuffer = Buffer.from(imageResponse.data);

            await sock.sendMessage(sender, {
                image: imageBuffer,
                caption: `🖼️ *${query}*\n\n👑 Queen Lara`
            });

        } catch (err) {
            console.error('Image command error:', err.message);
            await sock.sendMessage(sender, { text: '❌ Failed to fetch image. Please try a different query.' });
        }
    }
};
