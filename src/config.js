import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

export const config = {
  gmail: {
    clientId: process.env.GMAIL_CLIENT_ID,
    clientSecret: process.env.GMAIL_CLIENT_SECRET,
    redirectUri: process.env.GMAIL_REDIRECT_URI || 'http://localhost:3000/oauth2callback',
    scopes: ['https://www.googleapis.com/auth/gmail.readonly']
  },
  obsidian: {
    vaultPath: process.env.OBSIDIAN_VAULT_PATH,
    notesFolder: process.env.OBSIDIAN_NOTES_FOLDER || 'Plaud Transcripts'
  },
  email: {
    plaudEmail: process.env.PLAUD_EMAIL || 'noreply@plaud.ai'
  }
};

export function validateConfig() {
  const errors = [];

  if (!config.gmail.clientId) {
    errors.push('GMAIL_CLIENT_ID is not set in .env file');
  }
  if (!config.gmail.clientSecret) {
    errors.push('GMAIL_CLIENT_SECRET is not set in .env file');
  }
  if (!config.obsidian.vaultPath) {
    errors.push('OBSIDIAN_VAULT_PATH is not set in .env file');
  }

  if (errors.length > 0) {
    console.error('\n❌ Configuration errors:');
    errors.forEach(error => console.error(`  - ${error}`));
    console.error('\nPlease create a .env file based on .env.example\n');
    return false;
  }

  return true;
}
