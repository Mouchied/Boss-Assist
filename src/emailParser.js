export class EmailParser {
  parsePlaudEmail(email) {
    const { subject, body, date, timestamp } = email;

    // Extract different sections from the email
    const sections = {
      subject: subject,
      date: timestamp,
      summary: this.extractSummary(body),
      transcript: this.extractTranscript(body),
      metadata: this.extractMetadata(body, subject)
    };

    return sections;
  }

  extractSummary(body) {
    // Look for summary section in various formats
    const summaryPatterns = [
      /summary[:\s]*\n(.*?)(?=\n\n|transcript|$)/is,
      /summary[:\s]*\n([^]*?)(?=\n\ntranscript|\n\nfull transcript|$)/is,
      /(?:meeting|call|conversation)\s*summary[:\s]*\n([^]*?)(?=\n\ntranscript|\n\nfull transcript|$)/is,
      /## summary\n([^]*?)(?=\n##|$)/is
    ];

    for (const pattern of summaryPatterns) {
      const match = body.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    // If no summary section found, try to extract the first paragraph
    // that looks like a summary (usually after a greeting)
    const lines = body.split('\n').filter(line => line.trim());
    const summaryStartIndex = lines.findIndex(line =>
      line.toLowerCase().includes('summary') ||
      line.toLowerCase().includes('key points')
    );

    if (summaryStartIndex !== -1 && summaryStartIndex + 1 < lines.length) {
      const summaryLines = [];
      for (let i = summaryStartIndex + 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.toLowerCase().includes('transcript') ||
            line.toLowerCase().includes('full recording')) {
          break;
        }
        summaryLines.push(line);
      }
      if (summaryLines.length > 0) {
        return summaryLines.join('\n').trim();
      }
    }

    return '';
  }

  extractTranscript(body) {
    // Look for transcript section
    const transcriptPatterns = [
      /(?:full\s*)?transcript[:\s]*\n([^]*?)(?=\n\n---|$)/is,
      /transcript[:\s]*\n([^]*$)/is,
      /## transcript\n([^]*?)(?=\n##|$)/is,
      /full\s*recording[:\s]*\n([^]*$)/is
    ];

    for (const pattern of transcriptPatterns) {
      const match = body.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    // If no transcript section found, look for speaker patterns
    const speakerPattern = /(?:Speaker \d+:|Person \d+:|\w+:)/;
    if (speakerPattern.test(body)) {
      // Find where speaker dialogue starts
      const lines = body.split('\n');
      const transcriptStartIndex = lines.findIndex(line => speakerPattern.test(line));

      if (transcriptStartIndex !== -1) {
        return lines.slice(transcriptStartIndex).join('\n').trim();
      }
    }

    return '';
  }

  extractMetadata(body, subject) {
    const metadata = {};

    // Extract duration
    const durationMatch = body.match(/duration[:\s]*(\d+[:\d]*\s*(?:min|minutes?|sec|seconds?|hours?))/i);
    if (durationMatch) {
      metadata.duration = durationMatch[1].trim();
    }

    // Extract recording date/time if different from email date
    const recordingDateMatch = body.match(/recorded[:\s]*([^\n]+)/i);
    if (recordingDateMatch) {
      metadata.recordingDate = recordingDateMatch[1].trim();
    }

    // Extract language
    const languageMatch = body.match(/language[:\s]*([^\n]+)/i);
    if (languageMatch) {
      metadata.language = languageMatch[1].trim();
    }

    // Extract tags or categories from subject or body
    const tags = [];
    const tagMatch = body.match(/tags?[:\s]*([^\n]+)/i);
    if (tagMatch) {
      tags.push(...tagMatch[1].split(/[,;]/).map(t => t.trim()));
    }

    // Add subject-based tags
    if (subject.toLowerCase().includes('meeting')) tags.push('meeting');
    if (subject.toLowerCase().includes('call')) tags.push('call');
    if (subject.toLowerCase().includes('interview')) tags.push('interview');

    if (tags.length > 0) {
      metadata.tags = [...new Set(tags)]; // Remove duplicates
    }

    return metadata;
  }

  generateTitle(email, parsed) {
    // Generate a clean title from subject or content
    let title = email.subject;

    // Remove common email prefixes
    title = title.replace(/^(Re:|Fwd?:|FW:)\s*/i, '');

    // Remove "Plaud.ai" or similar branding
    title = title.replace(/plaud\.ai\s*[-:]/i, '');

    // If title is generic, try to create one from metadata
    if (!title || title.toLowerCase().includes('recording') || title.toLowerCase().includes('transcript')) {
      const date = email.timestamp.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      if (parsed.metadata.tags && parsed.metadata.tags.length > 0) {
        title = `${parsed.metadata.tags[0]} - ${date}`;
      } else {
        title = `Plaud Recording - ${date}`;
      }
    }

    return title.trim();
  }
}
