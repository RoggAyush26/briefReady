import type { ReactNode } from 'react';
import type { ConfirmedDetail, UnclearWording } from '../types/brief.ts';

interface RawRequestHighlighterProps {
  text: string;
  confirmedItems: ConfirmedDetail[];
  unclearItems: UnclearWording[];
  onSelectPhrase?: (phrase: string) => void;
}

interface TokenMatch {
  term: string;
  kind: 'confirmed' | 'unclear';
}

export function RawRequestHighlighter({
  text,
  confirmedItems,
  unclearItems,
  onSelectPhrase,
}: RawRequestHighlighterProps) {
  if (!text.trim()) {
    return (
      <p className="font-sans text-[13.5px] leading-[1.65] text-[#687794]">
        Paste a client message above to inspect quoted facts and unclear terms verbatim.
      </p>
    );
  }

  const tokens: TokenMatch[] = [];
  const seenTerms = new Set<string>();

  for (const item of unclearItems) {
    if (item.resolved) continue;
    const term = item.phrase.trim();
    if (!term || seenTerms.has(term.toLowerCase())) continue;
    seenTerms.add(term.toLowerCase());
    tokens.push({ term, kind: 'unclear' });
  }

  for (const item of confirmedItems) {
    const term = item.sourceQuote.trim();
    if (!term || term.length > 35 || seenTerms.has(term.toLowerCase())) continue;
    seenTerms.add(term.toLowerCase());
    tokens.push({ term, kind: 'confirmed' });
  }

  tokens.sort((a, b) => b.term.length - a.term.length);

  if (tokens.length === 0) {
    return (
      <div className="whitespace-pre-wrap font-sans text-[13.75px] leading-[1.75] text-[#172442]">
        “{text}”
      </div>
    );
  }

  const escaped = tokens.map((t) =>
    t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const matcher = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(matcher);

  const nodes: ReactNode[] = parts.map((part, idx) => {
    const match = tokens.find((t) => t.term.toLowerCase() === part.toLowerCase());
    if (!match) {
      return <span key={idx}>{part}</span>;
    }

    if (match.kind === 'confirmed') {
      return (
        <span
          key={idx}
          title="Confirmed in client text"
          className="inline rounded border border-[#0099CC]/35 bg-[#B9F2FF]/35 px-1.5 py-0.5 text-[#101B3C] font-medium"
        >
          {part}
        </span>
      );
    }

    return (
      <button
        key={idx}
        type="button"
        onClick={() => onSelectPhrase?.(match.term)}
        title={`Unclear wording: "${part}"`}
        className="inline rounded border border-[#345BFF]/40 bg-[#EAF0FF] px-1.5 py-0.5 text-[#101B3C] font-medium hover:bg-[#DCE5F5] transition-colors duration-200 cursor-pointer"
      >
        {part}
      </button>
    );
  });

  return (
    <div className="whitespace-pre-wrap font-sans text-[13.75px] leading-[1.75] text-[#172442]">
      “{nodes}”
    </div>
  );
}
