import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';
import { config } from './config.js';

export class ObsidianService {
  constructor() {
    this.vaultPath = config.obsidian.vaultPath;
    this.notesFolder = config.obsidian.notesFolder;
    this.notesFolderPath = join(this.vaultPath, this.notesFolder);
  }

  initialize() {
    // Validate vault path exists
    if (!existsSync(this.vaultPath)) {
      console.error(`❌ Obsidian vault not found at: ${this.vaultPath}`);
      console.error('   Please check your OBSIDIAN_VAULT_PATH in .env file');
      return false;
    }

    // Create notes folder if it doesn't exist
    if (!existsSync(this.notesFolderPath)) {
      console.log(`📁 Creating folder: ${this.notesFolder}`);
      mkdirSync(this.notesFolderPath, { recursive: true });
    }

    console.log(`✅ Obsidian vault connected: ${this.vaultPath}`);
    return true;
  }

  createNote(title, parsedEmail) {
    const { date, summary, transcript, metadata } = parsedEmail;

    // Generate markdown content
    const markdown = this.generateMarkdown(title, date, summary, transcript, metadata);

    // Create safe filename
    const filename = this.sanitizeFilename(title) + '.md';
    const filepath = join(this.notesFolderPath, filename);

    // Check if file already exists
    if (existsSync(filepath)) {
      console.log(`⏭️  Skipping (already exists): ${filename}`);
      return { created: false, filepath, filename };
    }

    // Write the note
    writeFileSync(filepath, markdown, 'utf-8');
    console.log(`✅ Created: ${filename}`);

    return { created: true, filepath, filename };
  }

  generateMarkdown(title, date, summary, transcript, metadata) {
    const lines = [];

    // Frontmatter (YAML metadata for Obsidian)
    lines.push('---');
    lines.push(`title: "${title.replace(/"/g, '\\"')}"`);
    lines.push(`date: ${date.toISOString()}`);
    lines.push('source: Plaud.ai');
    lines.push('type: transcript');

    if (metadata.tags && metadata.tags.length > 0) {
      lines.push(`tags: [${metadata.tags.map(t => `"${t}"`).join(', ')}]`);
    }

    if (metadata.duration) {
      lines.push(`duration: "${metadata.duration}"`);
    }

    if (metadata.language) {
      lines.push(`language: "${metadata.language}"`);
    }

    if (metadata.recordingDate) {
      lines.push(`recording_date: "${metadata.recordingDate}"`);
    }

    lines.push('---');
    lines.push('');

    // Title
    lines.push(`# ${title}`);
    lines.push('');

    // Metadata section
    lines.push('## 📋 Metadata');
    lines.push('');
    lines.push(`- **Date**: ${date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`);

    if (metadata.duration) {
      lines.push(`- **Duration**: ${metadata.duration}`);
    }

    if (metadata.language) {
      lines.push(`- **Language**: ${metadata.language}`);
    }

    if (metadata.tags && metadata.tags.length > 0) {
      lines.push(`- **Tags**: ${metadata.tags.map(t => `#${t.replace(/\s+/g, '-')}`).join(', ')}`);
    }

    lines.push('');

    // Summary section
    if (summary) {
      lines.push('## 📝 Summary');
      lines.push('');
      lines.push(summary);
      lines.push('');
    }

    // Transcript section
    if (transcript) {
      lines.push('## 🎙️ Transcript');
      lines.push('');
      lines.push(transcript);
      lines.push('');
    }

    // Footer
    lines.push('---');
    lines.push('');
    lines.push('*Imported from Plaud.ai via Gmail*');

    return lines.join('\n');
  }

  sanitizeFilename(filename) {
    // Remove or replace invalid filename characters
    return filename
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 200); // Limit length
  }

  getNotesList() {
    if (!existsSync(this.notesFolderPath)) {
      return [];
    }

    const { readdirSync } = await import('fs');
    const files = readdirSync(this.notesFolderPath);
    return files.filter(f => f.endsWith('.md'));
  }
}
