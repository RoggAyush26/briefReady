import type { ProjectBrief } from '../types/brief.ts';

export function formatBriefAsPlainText(brief: ProjectBrief): string {
  const lines: string[] = [];

  lines.push(brief.title.toUpperCase());
  lines.push('='.repeat(Math.min(brief.title.length, 60)));
  lines.push('');
  lines.push('ORIGINAL REQUEST');
  lines.push(`"${brief.rawRequest}"`);
  lines.push('');

  lines.push('01. CONFIRMED REQUIREMENTS');
  if (brief.confirmedDetails.length === 0) {
    lines.push('- None confirmed yet');
  } else {
    for (const item of brief.confirmedDetails) {
      lines.push(`- ${item.statement} (Quoted: "${item.sourceQuote}")`);
    }
  }
  lines.push('');

  lines.push('02. UNCLEAR WORDING');
  if (brief.unclearWording.length === 0) {
    lines.push('- None flagged');
  } else {
    for (const item of brief.unclearWording) {
      const state = item.resolved ? '[Resolved]' : '[Open]';
      lines.push(`- ${state} "${item.phrase}": ${item.reason}`);
      if (item.resolutionNote.trim()) {
        lines.push(`  Clarified: ${item.resolutionNote.trim()}`);
      }
    }
  }
  lines.push('');

  lines.push('03. MISSING DECISIONS (DO NOT GUESS)');
  if (brief.missingDecisions.length === 0) {
    lines.push('- All key decisions confirmed');
  } else {
    for (const item of brief.missingDecisions) {
      const state = item.resolved ? '[Confirmed]' : '[Awaiting client answer]';
      lines.push(`- ${item.topic} ${state}: ${item.headline}`);
      if (item.decisionNote.trim()) {
        lines.push(`  Answer: ${item.decisionNote.trim()}`);
      }
    }
  }
  lines.push('');

  lines.push('04. DELIVERABLES CHECKLIST');
  for (const item of brief.deliverables) {
    const check = item.completed ? '[x]' : '[ ]';
    lines.push(`${check} ${item.title} (${item.status})`);
  }
  lines.push('');

  lines.push('05. QUESTIONS FOR THE CLIENT');
  const activeQuestions = brief.clarificationQuestions.filter((q) => q.included);
  activeQuestions.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.topic}] ${q.question}`);
    if (q.answerNote.trim()) {
      lines.push(`   Answer: ${q.answerNote.trim()}`);
    } else if (q.options && q.options.length > 0) {
      lines.push(`   Options: ${q.options.join(' / ')}`);
    }
  });

  return lines.join('\n');
}

export function formatClientQuestionsEmail(brief: ProjectBrief): string {
  const questions = brief.clarificationQuestions.filter((q) => q.included && !q.answered);
  const list = questions.length > 0 ? questions : brief.clarificationQuestions.filter((q) => q.included);

  const lines: string[] = [];
  lines.push(`Subject: Quick questions before we scope — ${brief.title}`);
  lines.push('');
  lines.push('Hi there,');
  lines.push('');
  lines.push(
    'Thanks for sending over your request. Could you reply with your quick picks for the questions below so we can start right away?'
  );
  lines.push('');

  list.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.question}`);
    if (q.answerNote.trim()) {
      lines.push(`   Answer: ${q.answerNote.trim()}`);
    } else if (q.options && q.options.length > 0) {
      lines.push(`   Options: ${q.options.join(' / ')}`);
    }
  });

  lines.push('');
  lines.push('Once you share those answers, we will lock in the deliverables and kickoff plan.');
  lines.push('');
  lines.push('Best,');

  return lines.join('\n');
}
