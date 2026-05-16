# 👑 Queen Lara - WhatsApp Bot

A powerful WhatsApp bot built with Node.js and Baileys by **CharlessDev**.

## Features

- **Terminal-based pairing** — No QR code needed! Just enter your number and get a pairing code
- **Music downloads** — Search and download songs from YouTube
- **Video downloads** — Search and download videos from YouTube
- **Image search** — Fetch images from Google
- **AI Chat Mode** — Let Gemini AI take over and reply to all your messages
- **Easy deployment** — Works on Katabump, Render, Heroku, or locally

## Commands

| Command | Description |
|---------|-------------|
| `.menu` | Show bot menu with all commands |
| `.song <name>` | Download and send music |
| `.video <name>` | Download and send video |
| `.image <query>` | Search and send an image |
| `.ai on` | Activate Gemini AI auto-reply |
| `.ai off` | Deactivate AI auto-reply |
| `.support` | Get developer contact info |

## Setup

### Prerequisites

- Node.js 18+ installed
- yt-dlp installed (`pip install yt-dlp` or download from [yt-dlp releases](https://github.com/yt-dlp/yt-dlp/releases))
- A Gemini API key (free from [Google AI Studio](https://aistudio.google.com/apikey))

### Installation

1. Clone the repository:
```bash
git clone https://github.com/codexxx16/Queen-Lara-Bot.git
cd Queen-Lara-Bot
```

2. Install dependencies:
```bash
npm install
```

3. Create your `.env` file:
```bash
cp .env.example .env
```

4. Edit `.env` and add your credentials:
```
GEMINI_API_KEY=your_gemini_api_key_here
OWNER_NUMBER=your_whatsapp_number_here
```

5. Start the bot:
```bash
npm start
```

6. Enter your WhatsApp number when prompted and use the pairing code to link.

### Deploy on Katabump

1. Download the bot as a ZIP file
2. Upload to Katabump
3. Run `npm install` then `npm start`
4. Enter your phone number in the terminal
5. Enter the pairing code on WhatsApp

### Deploy on Render

1. Fork this repository
2. Create a new Web Service on [Render](https://render.com)
3. Connect your GitHub repo
4. Set environment variables (`GEMINI_API_KEY`, `OWNER_NUMBER`)
5. Set build command: `npm install`
6. Set start command: `npm start`

### Deploy on Heroku

1. Fork this repository
2. Create a new app on [Heroku](https://heroku.com)
3. Connect your GitHub repo
4. Add buildpacks: `heroku/nodejs`
5. Set config vars (`GEMINI_API_KEY`, `OWNER_NUMBER`)
6. Deploy

## Notes

- The bot stores session data in the `auth_info` folder
- First run requires pairing; subsequent runs will auto-connect
- yt-dlp must be installed on the host system for `.song` and `.video` commands
- WhatsApp file size limit is ~64MB; videos are capped at 50MB

## Developer

**CharlessDev** — [GitHub](https://github.com/codexxx16)

## License

MIT
