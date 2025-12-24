import { google } from 'googleapis';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createServer } from 'http';
import { parse } from 'url';
import { config } from './config.js';

const TOKEN_PATH = 'token.json';
const CREDENTIALS_PATH = 'credentials.json';

export class GmailService {
  constructor() {
    this.oauth2Client = null;
    this.gmail = null;
  }

  async initialize() {
    try {
      // Try to load existing credentials
      if (!existsSync(CREDENTIALS_PATH)) {
        console.log('\nℹ️  No credentials.json found.');
        console.log('   Creating one from environment variables...\n');

        const credentials = {
          installed: {
            client_id: config.gmail.clientId,
            client_secret: config.gmail.clientSecret,
            redirect_uris: [config.gmail.redirectUri]
          }
        };

        writeFileSync(CREDENTIALS_PATH, JSON.stringify(credentials, null, 2));
      }

      const credentials = JSON.parse(readFileSync(CREDENTIALS_PATH));
      const { client_secret, client_id, redirect_uris } = credentials.installed || credentials.web;

      this.oauth2Client = new google.auth.OAuth2(
        client_id,
        client_secret,
        redirect_uris[0]
      );

      // Check if we have a token
      if (existsSync(TOKEN_PATH)) {
        const token = JSON.parse(readFileSync(TOKEN_PATH));
        this.oauth2Client.setCredentials(token);
      } else {
        await this.getNewToken();
      }

      this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
      return true;
    } catch (error) {
      console.error('Error initializing Gmail service:', error.message);
      return false;
    }
  }

  async getNewToken() {
    const authUrl = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: config.gmail.scopes,
    });

    console.log('\n🔐 Authorize this app by visiting this URL:\n');
    console.log(authUrl);
    console.log('\n📋 Waiting for authorization...\n');

    return new Promise((resolve, reject) => {
      const server = createServer(async (req, res) => {
        try {
          if (req.url.indexOf('/oauth2callback') > -1) {
            const qs = parse(req.url, true).query;
            res.end('Authentication successful! You can close this window.');
            server.close();

            const { tokens } = await this.oauth2Client.getToken(qs.code);
            this.oauth2Client.setCredentials(tokens);
            writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
            console.log('✅ Token stored to', TOKEN_PATH);
            resolve(this.oauth2Client);
          }
        } catch (e) {
          reject(e);
        }
      }).listen(3000, () => {
        console.log('🌐 OAuth server listening on http://localhost:3000');
      });
    });
  }

  async fetchPlaudEmails(maxResults = 50) {
    try {
      console.log(`\n🔍 Searching for emails from ${config.email.plaudEmail}...`);

      const query = `from:${config.email.plaudEmail}`;

      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: maxResults
      });

      const messages = response.data.messages || [];

      if (messages.length === 0) {
        console.log('📭 No messages found from Plaud.ai');
        return [];
      }

      console.log(`📧 Found ${messages.length} messages from Plaud.ai`);
      console.log('📥 Fetching email details...\n');

      const emails = [];
      for (const message of messages) {
        const email = await this.getEmailDetails(message.id);
        if (email) {
          emails.push(email);
        }
      }

      return emails;
    } catch (error) {
      console.error('Error fetching emails:', error.message);
      throw error;
    }
  }

  async getEmailDetails(messageId) {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const message = response.data;
      const headers = message.payload.headers;

      const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
      const date = headers.find(h => h.name === 'Date')?.value || '';
      const from = headers.find(h => h.name === 'From')?.value || '';

      let body = '';

      // Extract body content
      if (message.payload.parts) {
        for (const part of message.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body.data) {
            body += Buffer.from(part.body.data, 'base64').toString('utf-8');
          } else if (part.mimeType === 'text/html' && part.body.data && !body) {
            // Use HTML if plain text not available
            const htmlBody = Buffer.from(part.body.data, 'base64').toString('utf-8');
            body = this.stripHtml(htmlBody);
          }
        }
      } else if (message.payload.body.data) {
        body = Buffer.from(message.payload.body.data, 'base64').toString('utf-8');
      }

      return {
        id: messageId,
        subject,
        date,
        from,
        body,
        timestamp: new Date(date)
      };
    } catch (error) {
      console.error(`Error fetching email ${messageId}:`, error.message);
      return null;
    }
  }

  stripHtml(html) {
    // Basic HTML stripping - removes tags and decodes entities
    return html
      .replace(/<style[^>]*>.*?<\/style>/gis, '')
      .replace(/<script[^>]*>.*?<\/script>/gis, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }
}
