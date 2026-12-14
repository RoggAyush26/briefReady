import type { BriefRevision, ProjectBrief } from '../types/brief.ts';

export interface TextDiffSegment {
  type: 'unchanged' | 'added' | 'removed';
  text: string;
}

export interface BriefDiffItem {
  section:
    | 'Confirmed Requirements'
    | 'Unclear Wording'
    | 'Missing Decisions'
    | 'Deliverables'
    | 'Quick Questions';
  kind: 'added' | 'removed' | 'updated';
  title: string;
  detail?: string;
}

export interface BriefComparisonResult {
  requestSegments: TextDiffSegment[];
  requestChanged: boolean;
  titleChanged: boolean;
  baseTitle: string;
  targetTitle: string;
  changes: BriefDiffItem[];
  addedCount: number;
  removedCount: number;
  updatedCount: number;
  hasAnyChange: boolean;
}

function splitIntoSentencesOrLines(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const chunks: string[] = [];
  for (const line of normalized.split('\n')) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    const sentences = trimmedLine.match(/[^.!?]+[.!?]*/g);
    if (sentences) {
      for (const s of sentences) {
        const clean = s.trim();
        if (clean) chunks.push(clean);
      }
    } else {
      chunks.push(trimmedLine);
    }
  }
  return chunks;
}

export function diffRequestText(baseText: string, targetText: string): TextDiffSegment[] {
  const a = splitIntoSentencesOrLines(baseText);
  const b = splitIntoSentencesOrLines(targetText);

  if (a.length === 0 && b.length === 0) return [];
  if (a.length === 0) return b.map((text) => ({ type: 'added', text }));
  if (b.length === 0) return a.map((text) => ({ type: 'removed', text }));

  // Longest Common Subsequence (LCS) matrix over sentences
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: TextDiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'unchanged', text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', text: a[i] });
      i += 1;
    } else {
      result.push({ type: 'added', text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    result.push({ type: 'removed', text: a[i] });
    i += 1;
  }
  while (j < n) {
    result.push({ type: 'added', text: b[j] });
    j += 1;
  }

  return result;
}

function normalizeKey(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function compareBriefRevisions(
  base: Pick<BriefRevision, 'rawRequest' | 'brief'>,
  target: Pick<BriefRevision, 'rawRequest' | 'brief'>
): BriefComparisonResult {
  const requestSegments = diffRequestText(base.rawRequest, target.rawRequest);
  const requestChanged = requestSegments.some((seg) => seg.type !== 'unchanged');

  const baseBrief: ProjectBrief = base.brief;
  const targetBrief: ProjectBrief = target.brief;
  const titleChanged = baseBrief.title.trim() !== targetBrief.title.trim();

  const changes: BriefDiffItem[] = [];

  // 1. Confirmed Requirements
  const baseConfirmedMap = new Map(
    baseBrief.confirmedDetails.map((d) => [normalizeKey(d.statement), d])
  );
  const targetConfirmedMap = new Map(
    targetBrief.confirmedDetails.map((d) => [normalizeKey(d.statement), d])
  );
  for (const [key, item] of targetConfirmedMap) {
    if (!baseConfirmedMap.has(key)) {
      changes.push({
        section: 'Confirmed Requirements',
        kind: 'added',
        title: item.statement,
        detail: item.sourceQuote ? `Quoted: “${item.sourceQuote}”` : undefined,
      });
    }
  }
  for (const [key, item] of baseConfirmedMap) {
    if (!targetConfirmedMap.has(key)) {
      changes.push({
        section: 'Confirmed Requirements',
        kind: 'removed',
        title: item.statement,
      });
    }
  }

  // 2. Unclear Wording
  const baseUnclearMap = new Map(
    baseBrief.unclearWording.map((u) => [normalizeKey(u.phrase), u])
  );
  const targetUnclearMap = new Map(
    targetBrief.unclearWording.map((u) => [normalizeKey(u.phrase), u])
  );
  for (const [key, item] of targetUnclearMap) {
    const prev = baseUnclearMap.get(key);
    if (!prev) {
      changes.push({
        section: 'Unclear Wording',
        kind: 'added',
        title: `Flagged phrase: “${item.phrase}”`,
        detail: item.suggestedClarification,
      });
    } else if (
      prev.resolved !== item.resolved ||
      prev.resolutionNote.trim() !== item.resolutionNote.trim()
    ) {
      changes.push({
        section: 'Unclear Wording',
        kind: 'updated',
        title: `“${item.phrase}” ${item.resolved ? 'marked clear' : 'updated'}`,
        detail: item.resolutionNote.trim()
          ? `Note: ${item.resolutionNote.trim()}`
          : undefined,
      });
    }
  }
  for (const [key, item] of baseUnclearMap) {
    if (!targetUnclearMap.has(key)) {
      changes.push({
        section: 'Unclear Wording',
        kind: 'removed',
        title: `Removed unclear phrase: “${item.phrase}”`,
      });
    }
  }

  // 3. Missing Decisions
  const baseMissingMap = new Map(
    baseBrief.missingDecisions.map((m) => [normalizeKey(m.headline || m.topic), m])
  );
  const targetMissingMap = new Map(
    targetBrief.missingDecisions.map((m) => [normalizeKey(m.headline || m.topic), m])
  );
  for (const [key, item] of targetMissingMap) {
    const prev = baseMissingMap.get(key);
    if (!prev) {
      changes.push({
        section: 'Missing Decisions',
        kind: 'added',
        title: item.headline || item.topic,
        detail: item.decisionNote.trim()
          ? `Decision: ${item.decisionNote.trim()}`
          : item.prompt,
      });
    } else if (
      prev.resolved !== item.resolved ||
      prev.decisionNote.trim() !== item.decisionNote.trim()
    ) {
      changes.push({
        section: 'Missing Decisions',
        kind: 'updated',
        title: `${item.headline || item.topic}${
          item.resolved ? ' (Decided)' : ' (Updated)'
        }`,
        detail: item.decisionNote.trim()
          ? `Previous: ${prev.decisionNote.trim() || 'Empty'} → Now: ${item.decisionNote.trim()}`
          : 'Marked decided',
      });
    }
  }
  for (const [key, item] of baseMissingMap) {
    if (!targetMissingMap.has(key)) {
      changes.push({
        section: 'Missing Decisions',
        kind: 'removed',
        title: item.headline || item.topic,
      });
    }
  }

  // 4. Deliverables
  const baseDelivMap = new Map(
    baseBrief.deliverables.map((d) => [normalizeKey(d.title), d])
  );
  const targetDelivMap = new Map(
    targetBrief.deliverables.map((d) => [normalizeKey(d.title), d])
  );
  for (const [key, item] of targetDelivMap) {
    const prev = baseDelivMap.get(key);
    if (!prev) {
      changes.push({
        section: 'Deliverables',
        kind: 'added',
        title: item.title,
        detail: `${item.status} · ${item.description}`,
      });
    } else if (prev.status !== item.status || prev.completed !== item.completed) {
      changes.push({
        section: 'Deliverables',
        kind: 'updated',
        title: item.title,
        detail: `Status: ${prev.status} → ${item.status}${
          item.completed ? ' (Checked off)' : ''
        }`,
      });
    }
  }
  for (const [key, item] of baseDelivMap) {
    if (!targetDelivMap.has(key)) {
      changes.push({
        section: 'Deliverables',
        kind: 'removed',
        title: item.title,
      });
    }
  }

  // 5. Quick Questions
  const baseQuestionMap = new Map(
    baseBrief.clarificationQuestions.map((q) => [normalizeKey(q.question), q])
  );
  const targetQuestionMap = new Map(
    targetBrief.clarificationQuestions.map((q) => [normalizeKey(q.question), q])
  );
  for (const [key, item] of targetQuestionMap) {
    const prev = baseQuestionMap.get(key);
    if (!prev) {
      changes.push({
        section: 'Quick Questions',
        kind: 'added',
        title: item.question,
        detail: item.answerNote.trim()
          ? `Answer: ${item.answerNote.trim()}`
          : undefined,
      });
    } else if (
      prev.answered !== item.answered ||
      prev.answerNote.trim() !== item.answerNote.trim() ||
      prev.included !== item.included
    ) {
      changes.push({
        section: 'Quick Questions',
        kind: 'updated',
        title: item.question,
        detail: item.answerNote.trim()
          ? `Client answer: ${prev.answerNote.trim() || 'Unanswered'} → ${item.answerNote.trim()}`
          : item.included
            ? 'Included in client list'
            : 'Excluded from client list',
      });
    }
  }
  for (const [key, item] of baseQuestionMap) {
    if (!targetQuestionMap.has(key)) {
      changes.push({
        section: 'Quick Questions',
        kind: 'removed',
        title: item.question,
      });
    }
  }

  const addedCount =
    changes.filter((c) => c.kind === 'added').length +
    requestSegments.filter((s) => s.type === 'added').length;
  const removedCount =
    changes.filter((c) => c.kind === 'removed').length +
    requestSegments.filter((s) => s.type === 'removed').length;
  const updatedCount =
    changes.filter((c) => c.kind === 'updated').length + (titleChanged ? 1 : 0);

  return {
    requestSegments,
    requestChanged,
    titleChanged,
    baseTitle: baseBrief.title,
    targetTitle: targetBrief.title,
    changes,
    addedCount,
    removedCount,
    updatedCount,
    hasAnyChange: requestChanged || titleChanged || changes.length > 0,
  };
}
