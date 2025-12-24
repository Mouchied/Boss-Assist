# Gmail to Obsidian - Plaud.ai Integration

Automatically fetch Plaud.ai email transcripts and summaries from Gmail and save them as beautifully formatted Obsidian notes.

## Features

- 📧 Fetches emails from Plaud.ai in your Gmail account
- 🎙️ Extracts transcripts and summaries from email content
- 📝 Creates formatted Obsidian markdown notes with YAML frontmatter
- 🏷️ Automatically tags notes based on content
- ⏭️ Skips duplicate notes (won't recreate existing ones)
- 🔐 Secure OAuth2 authentication with Gmail

## Prerequisites

- Node.js (v16 or higher)
- A Gmail account with Plaud.ai emails
- An Obsidian vault
- Google Cloud Console project (for Gmail API access)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Gmail API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select an existing one)
3. Enable the Gmail API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Select "Desktop app" as application type
   - Name it (e.g., "Gmail to Obsidian")
   - Click "Create"
5. Download the credentials:
   - Click the download icon next to your OAuth 2.0 Client ID
   - Save as `credentials.json` in the project root
   - OR copy the Client ID and Client Secret for the .env file

### 3. Configure Environment Variables

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Edit `.env` and fill in your details:

```env
# Gmail API Credentials (from Google Cloud Console)
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REDIRECT_URI=http://localhost:3000/oauth2callback

# Obsidian Vault Path (full path to your vault folder)
OBSIDIAN_VAULT_PATH=/Users/yourname/Documents/MyVault

# Folder within vault where notes will be saved
OBSIDIAN_NOTES_FOLDER=Plaud Transcripts

# Email filter (default: noreply@plaud.ai)
PLAUD_EMAIL=noreply@plaud.ai
```

### 4. First Run - Authenticate with Gmail

On first run, the tool will:
1. Open your browser for Gmail authentication
2. Ask you to grant read-only access to your Gmail
3. Save an access token locally (in `token.json`)

```bash
npm run sync
```

Follow the authentication prompts in your browser.

## Usage

### Sync Plaud.ai Emails to Obsidian

```bash
npm run sync
```

This will:
- Connect to your Gmail account
- Fetch emails from Plaud.ai
- Parse transcripts and summaries
- Create Obsidian notes in your specified folder
- Skip notes that already exist

### Show Help

```bash
npm start help
```

## Note Format

Each Obsidian note includes:

### YAML Frontmatter
```yaml
---
title: "Meeting Notes - Jan 15"
date: 2025-01-15T10:30:00.000Z
source: Plaud.ai
type: transcript
tags: ["meeting", "call"]
duration: "15 min"
language: "English"
---
```

### Sections
- **Metadata**: Date, duration, language, tags
- **Summary**: Key points from the email
- **Transcript**: Full transcript with speaker labels

## File Structure

```
Boss-Assist/
├── src/
│   ├── index.js           # Main CLI application
│   ├── gmailService.js    # Gmail API integration
│   ├── emailParser.js     # Email content parser
│   ├── obsidianService.js # Obsidian note generator
│   └── config.js          # Configuration management
├── .env                   # Your configuration (gitignored)
├── .env.example           # Configuration template
├── credentials.json       # Gmail API credentials (gitignored)
├── token.json            # OAuth token (gitignored)
├── package.json          # Node.js dependencies
└── README.md             # This file
```

## Troubleshooting

### "Configuration errors" on startup

Make sure you've:
- Created a `.env` file from `.env.example`
- Filled in all required values (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, OBSIDIAN_VAULT_PATH)

### "Obsidian vault not found"

Check that:
- The path in `OBSIDIAN_VAULT_PATH` is correct and absolute
- The vault folder exists on your system
- You have write permissions to the vault folder

### "No messages found from Plaud.ai"

Verify that:
- You have Plaud.ai emails in your Gmail account
- The `PLAUD_EMAIL` address matches the sender (check your emails)
- Your Gmail authentication is working

### Authentication issues

If authentication fails:
1. Delete `token.json` to force re-authentication
2. Check that your `credentials.json` or `.env` credentials are correct
3. Make sure the Gmail API is enabled in Google Cloud Console
4. Verify the OAuth consent screen is configured

## Security Notes

- The tool requests **read-only** access to your Gmail (`gmail.readonly` scope)
- Credentials and tokens are stored locally and never shared
- All files containing secrets are in `.gitignore`
- Never commit `.env`, `credentials.json`, or `token.json` to version control

## Advanced Configuration

### Change Email Sender

To fetch emails from a different sender, update `.env`:

```env
PLAUD_EMAIL=different-sender@example.com
```

### Change Note Location

To save notes to a different folder in your vault:

```env
OBSIDIAN_NOTES_FOLDER=Meeting Notes/Transcripts
```

### Fetch More Emails

Edit `src/index.js` line 52 to change the maximum number of emails fetched:

```javascript
const emails = await gmailService.fetchPlaudEmails(100); // Default is 50
```

## License

MIT

## Contributing

Issues and pull requests welcome!

## Questions?

Check the [Gmail API Documentation](https://developers.google.com/gmail/api) for API-related questions.
