#!/usr/bin/env node

import { config, validateConfig } from './config.js';
import { GmailService } from './gmailService.js';
import { EmailParser } from './emailParser.js';
import { ObsidianService } from './obsidianService.js';

async function main() {
  console.log('\n📧 Gmail to Obsidian - Plaud.ai Integration\n');
  console.log('='.repeat(50));

  // Validate configuration
  if (!validateConfig()) {
    process.exit(1);
  }

  // Initialize services
  console.log('\n🔧 Initializing services...\n');

  const gmailService = new GmailService();
  const emailParser = new EmailParser();
  const obsidianService = new ObsidianService();

  // Initialize Gmail
  const gmailInitialized = await gmailService.initialize();
  if (!gmailInitialized) {
    console.error('\n❌ Failed to initialize Gmail service');
    process.exit(1);
  }
  console.log('✅ Gmail service initialized');

  // Initialize Obsidian
  const obsidianInitialized = obsidianService.initialize();
  if (!obsidianInitialized) {
    console.error('\n❌ Failed to initialize Obsidian service');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(50));

  // Get command from args
  const command = process.argv[2] || 'sync';

  if (command === 'sync') {
    await syncEmails(gmailService, emailParser, obsidianService);
  } else if (command === 'help' || command === '--help' || command === '-h') {
    showHelp();
  } else {
    console.log(`\n❌ Unknown command: ${command}`);
    showHelp();
    process.exit(1);
  }
}

async function syncEmails(gmailService, emailParser, obsidianService) {
  try {
    // Fetch emails
    const emails = await gmailService.fetchPlaudEmails(50);

    if (emails.length === 0) {
      console.log('\n✅ No emails to process');
      return;
    }

    console.log('=' .repeat(50));
    console.log('\n📝 Processing emails and creating Obsidian notes...\n');

    let created = 0;
    let skipped = 0;
    let errors = 0;

    for (const email of emails) {
      try {
        // Parse email content
        const parsed = emailParser.parsePlaudEmail(email);

        // Generate title
        const title = emailParser.generateTitle(email, parsed);

        // Create Obsidian note
        const result = obsidianService.createNote(title, parsed);

        if (result.created) {
          created++;
        } else {
          skipped++;
        }
      } catch (error) {
        console.error(`❌ Error processing email: ${error.message}`);
        errors++;
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log('\n📊 Sync Summary:');
    console.log(`   ✅ Created: ${created} note(s)`);
    console.log(`   ⏭️  Skipped: ${skipped} note(s) (already exist)`);
    if (errors > 0) {
      console.log(`   ❌ Errors: ${errors}`);
    }
    console.log(`   📧 Total emails processed: ${emails.length}`);
    console.log('\n✨ Sync completed!\n');

  } catch (error) {
    console.error('\n❌ Sync failed:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
Usage: npm run sync

Commands:
  sync        Fetch Plaud.ai emails from Gmail and create Obsidian notes
  help        Show this help message

Configuration:
  Edit .env file to configure:
  - GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET (from Google Cloud Console)
  - OBSIDIAN_VAULT_PATH (path to your Obsidian vault)
  - OBSIDIAN_NOTES_FOLDER (folder name within vault)

First Time Setup:
  1. Copy .env.example to .env
  2. Fill in your Gmail API credentials
  3. Set your Obsidian vault path
  4. Run 'npm install' to install dependencies
  5. Run 'npm run sync' to start syncing

For more information, see README.md
`);
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('\n❌ Unhandled error:', error);
  process.exit(1);
});

// Run main function
main();
