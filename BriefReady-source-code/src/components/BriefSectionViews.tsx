import { useState } from 'react';
import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  ClarificationQuestion,
  ConfirmedDetail,
  DeliverableItem,
  MissingDecision,
  UnclearWording,
} from '../types/brief.ts';

function parseSelectedList(note: string): string[] {
  return note
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function getMatchedPresetOptions(note: string, presetOptions: string[]): string[] {
  const parts = parseSelectedList(note);
  return presetOptions.filter((preset) =>
    parts.some((p) => p.toLowerCase() === preset.toLowerCase())
  );
}

function toggleMultiSelectNote(
  currentNote: string,
  option: string,
  presetOptions: string[]
): { nextNote: string; nextSelected: string[] } {
  const parts = parseSelectedList(currentNote);
  const exists = parts.some((p) => p.toLowerCase() === option.toLowerCase());
  const nextParts = exists
    ? parts.filter((p) => p.toLowerCase() !== option.toLowerCase())
    : [...parts, option];
  return {
    nextNote: nextParts.join(', '),
    nextSelected: presetOptions.filter((preset) =>
      nextParts.some((p) => p.toLowerCase() === preset.toLowerCase())
    ),
  };
}

interface ConfirmedSectionProps {
  items: ConfirmedDetail[];
  onChange: (items: ConfirmedDetail[]) => void;
}

export function ConfirmedSection({ items, onChange }: ConfirmedSectionProps) {
  const [newFact, setNewFact] = useState('');

  const handleAdd = () => {
    const trimmed = newFact.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `conf-${Date.now()}`,
        category: 'Feature',
        statement: trimmed,
        sourceQuote: trimmed,
      },
    ]);
    setNewFact('');
  };

  return (
    <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 flex flex-col justify-between shadow-[0_2px_12px_rgba(52,91,255,0.04)] hover:shadow-[0_6px_20px_rgba(52,91,255,0.08)] transition-all duration-200">
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-3.5">
          <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#101B3C]">
            <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
              01.
            </span>
            Confirmed Requirements
          </h3>
          <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#007BA7] whitespace-nowrap">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="font-sans text-[12.5px] leading-[1.6] text-[#687794] py-3">
            No confirmed requirements extracted yet. Add verified facts below.
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/45 px-3.5 py-2.5 flex items-start justify-between gap-2.5 transition-colors duration-200"
              >
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    aria-label="Confirmed requirement"
                    value={item.statement}
                    onChange={(e) =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id ? { ...i, statement: e.target.value } : i
                        )
                      )
                    }
                    className="w-full font-sans text-[13px] font-medium leading-[1.5] text-[#172442] bg-transparent focus:outline-none"
                  />
                  <p className="font-sans text-[11.5px] leading-[1.45] text-[#687794] mt-0.5 truncate">
                    Quoted “{item.sourceQuote}”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                  aria-label="Remove confirmed requirement"
                  className="text-[#687794] hover:text-[#DC2626] p-1 transition-colors duration-200 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#DCE5F5] flex items-center gap-2">
        <input
          type="text"
          value={newFact}
          onChange={(e) => setNewFact(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add confirmed fact..."
          className="flex-1 min-w-0 font-sans text-[12.5px] leading-[1.45] bg-[#F7F4ED] border border-[#DCE5F5] rounded-lg px-3 py-2 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#345BFF] transition-colors duration-200"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newFact.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 font-sans text-[12px] font-semibold text-white bg-[#345BFF] border border-[#345BFF] rounded-lg hover:bg-[#2547DB] hover:border-[#2547DB] disabled:opacity-45 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}

interface UnclearSectionProps {
  items: UnclearWording[];
  highlightedPhrase?: string | null;
  onChange: (items: UnclearWording[]) => void;
}

export function UnclearSection({
  items,
  highlightedPhrase,
  onChange,
}: UnclearSectionProps) {
  const openCount = items.filter((i) => !i.resolved).length;

  return (
    <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] hover:shadow-[0_6px_20px_rgba(52,91,255,0.08)] transition-all duration-200">
      <div className="flex items-baseline justify-between gap-2 mb-3.5">
        <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#101B3C]">
          <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
            02.
          </span>
          Unclear Wording
        </h3>
        <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#345BFF] whitespace-nowrap">
          {openCount} open
        </span>
      </div>

      {items.length === 0 ? (
        <p className="font-sans text-[12.5px] leading-[1.6] text-[#687794] py-3">
          No ambiguous phrasing detected in this message.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isHighlighted =
              highlightedPhrase &&
              item.phrase.toLowerCase() === highlightedPhrase.toLowerCase();

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3.5 transition-colors duration-200 ${
                  isHighlighted
                    ? 'border-[#345BFF] bg-[#EAF0FF]'
                    : item.resolved
                      ? 'border-[#DCE5F5] bg-[#F7F4ED]/60 opacity-75'
                      : 'border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-medium text-[#101B3C] bg-[#EAF0FF] border border-[#DCE5F5] rounded px-1.5 py-0.5">
                    “{item.phrase}”
                  </span>
                  {item.resolved && (
                    <span className="font-sans text-[11.5px] font-medium text-[#007BA7]">
                      Resolved
                    </span>
                  )}
                </div>

                <p className="font-sans text-[12.5px] leading-[1.58] text-[#687794] mt-2">
                  {item.reason}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Clarification for ${item.phrase}`}
                    value={item.resolutionNote}
                    onChange={(e) =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id
                            ? { ...i, resolutionNote: e.target.value }
                            : i
                        )
                      )
                    }
                    placeholder="Client clarified as..."
                    className="flex-1 min-w-0 font-sans text-[12.5px] leading-[1.45] bg-[#FFFFFF] border border-[#DCE5F5] rounded-md px-2.5 py-1.5 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:border-[#345BFF] transition-colors duration-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id ? { ...i, resolved: !i.resolved } : i
                        )
                      )
                    }
                    className="px-2.5 py-1.5 font-sans text-[12px] font-medium text-[#345BFF] bg-[#EAF0FF] border border-[#DCE5F5] rounded-md hover:bg-[#DCE5F5] hover:text-[#101B3C] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface MissingSectionProps {
  items: MissingDecision[];
  onChange: (items: MissingDecision[]) => void;
}

export function MissingSection({ items, onChange }: MissingSectionProps) {
  const openCount = items.filter((i) => !i.resolved).length;

  return (
    <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] hover:shadow-[0_6px_20px_rgba(52,91,255,0.08)] transition-all duration-200">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#101B3C]">
          <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
            03.
          </span>
          Missing Decisions (Do Not Guess)
        </h3>
        <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#345BFF] whitespace-nowrap">
          {openCount} missing
        </span>
      </div>
      <p className="font-sans text-[12.5px] leading-[1.6] text-[#687794] mb-3.5">
        These essential details are absent from the client’s message. Record their answer once received to confirm them.
      </p>

      {items.length === 0 ? (
        <p className="font-sans text-[12.5px] leading-[1.6] text-[#007BA7] font-medium py-2">
          All key scoping decisions are accounted for.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const hasMultiOptions = Boolean(item.multiSelect && item.options?.length);
            const activeSelections = hasMultiOptions
              ? getMatchedPresetOptions(item.decisionNote, item.options!)
              : [];

            return (
              <div
                key={item.id}
                className={`rounded-lg border p-3.5 transition-colors duration-200 ${
                  item.resolved
                    ? 'border-[#0099CC]/35 bg-[#B9F2FF]/20'
                    : 'border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/45'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-display text-[13px] font-semibold tracking-[-0.01em] text-[#101B3C]">
                      {item.topic}
                    </span>
                    {hasMultiOptions && (
                      <span className="font-sans text-[11px] font-medium text-[#687794]">
                        · Select one or more
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-sans text-[11.5px] font-medium whitespace-nowrap ${
                      item.resolved ? 'text-[#007BA7]' : 'text-[#345BFF]'
                    }`}
                  >
                    {item.resolved ? 'Confirmed' : 'Awaiting client answer'}
                  </span>
                </div>

                <p className="font-sans text-[13px] font-medium leading-[1.55] text-[#172442] mt-1">
                  {item.headline}
                </p>
                <p className="font-sans text-[12px] leading-[1.55] text-[#687794] mt-0.5">
                  {item.impact}
                </p>

                {hasMultiOptions && (
                  <div
                    role="group"
                    aria-label={`Select ${item.topic} options`}
                    className="mt-2.5 flex flex-wrap gap-2"
                  >
                    {item.options!.map((option) => {
                      const isSelected = activeSelections.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            const { nextNote, nextSelected } = toggleMultiSelectNote(
                              item.decisionNote,
                              option,
                              item.options!
                            );
                            onChange(
                              items.map((i) =>
                                i.id === item.id
                                  ? {
                                      ...i,
                                      decisionNote: nextNote,
                                      selectedOptions: nextSelected,
                                      resolved: nextNote.trim().length > 0,
                                    }
                                  : i
                              )
                            );
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-sans text-[12px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'bg-[#345BFF] text-white border-[#345BFF] shadow-[0_2px_8px_rgba(52,91,255,0.22)]'
                              : 'bg-[#FFFFFF] text-[#172442] border-[#DCE5F5] hover:border-[#345BFF]/55 hover:bg-[#EAF0FF]/70'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 shrink-0" />}
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Answer for ${item.topic}`}
                    value={item.decisionNote}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      onChange(
                        items.map((i) =>
                          i.id === item.id
                            ? {
                                ...i,
                                decisionNote: nextValue,
                                selectedOptions: hasMultiOptions
                                  ? getMatchedPresetOptions(nextValue, i.options!)
                                  : i.selectedOptions,
                              }
                            : i
                        )
                      );
                    }}
                    placeholder={
                      hasMultiOptions
                        ? 'Select features above or add more requests...'
                        : "Record client's answer here once confirmed..."
                    }
                    className="flex-1 min-w-0 font-sans text-[12.5px] leading-[1.45] bg-[#FFFFFF] border border-[#DCE5F5] rounded-md px-2.5 py-1.5 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:border-[#345BFF] transition-colors duration-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        items.map((i) =>
                          i.id === item.id ? { ...i, resolved: !i.resolved } : i
                        )
                      )
                    }
                    className="px-2.5 py-1.5 font-sans text-[12px] font-medium text-[#345BFF] bg-[#EAF0FF] border border-[#DCE5F5] rounded-md hover:bg-[#DCE5F5] hover:text-[#101B3C] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.resolved ? 'Reopen' : 'Confirm +'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface DeliverablesSectionProps {
  items: DeliverableItem[];
  onChange: (items: DeliverableItem[]) => void;
}

export function DeliverablesSection({ items, onChange }: DeliverablesSectionProps) {
  const [newTitle, setNewTitle] = useState('');
  const doneCount = items.filter((i) => i.completed).length;

  const handleAdd = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `deliv-${Date.now()}`,
        title: trimmed,
        category: 'Scope',
        description: 'Added deliverable item.',
        status: 'Pending client answer',
        completed: false,
      },
    ]);
    setNewTitle('');
  };

  return (
    <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] hover:shadow-[0_6px_20px_rgba(52,91,255,0.08)] transition-all duration-200">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#101B3C]">
          <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
            04.
          </span>
          Deliverables Checklist
        </h3>
        <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#687794] whitespace-nowrap">
          {doneCount}/{items.length} done
        </span>
      </div>
      <p className="font-sans text-[12.5px] leading-[1.6] text-[#687794] mb-3.5">
        Deliverable statuses stay blocked until pending client answers are confirmed.
      </p>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/45 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors duration-200"
          >
            <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={item.completed}
                onChange={(e) =>
                  onChange(
                    items.map((i) =>
                      i.id === item.id ? { ...i, completed: e.target.checked } : i
                    )
                  )
                }
                className="h-3.5 w-3.5 rounded border-[#DCE5F5] bg-[#FFFFFF] accent-[#345BFF] cursor-pointer shrink-0"
              />
              <span
                className={`font-sans text-[13px] leading-[1.45] truncate ${
                  item.completed ? 'line-through text-[#687794]' : 'text-[#172442] font-medium'
                }`}
              >
                {item.title}
              </span>
            </label>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onChange(
                    items.map((i) =>
                      i.id === item.id
                        ? {
                            ...i,
                            status:
                              i.status === 'Confirmed'
                                ? 'Pending client answer'
                                : 'Confirmed',
                          }
                        : i
                    )
                  )
                }
                className={`font-sans text-[11.5px] font-medium whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                  item.status === 'Confirmed'
                    ? 'text-[#007BA7] hover:text-[#101B3C]'
                    : 'text-[#345BFF] hover:text-[#2547DB]'
                }`}
              >
                {item.status}
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                aria-label="Remove deliverable"
                className="text-[#687794] hover:text-[#DC2626] p-0.5 transition-colors duration-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#DCE5F5] flex items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add deliverable item..."
          className="flex-1 min-w-0 font-sans text-[12.5px] leading-[1.45] bg-[#F7F4ED] border border-[#DCE5F5] rounded-lg px-3 py-2 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#345BFF] transition-colors duration-200"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newTitle.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 font-sans text-[12px] font-semibold text-white bg-[#345BFF] border border-[#345BFF] rounded-lg hover:bg-[#2547DB] hover:border-[#2547DB] disabled:opacity-45 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}

interface QuestionsSectionProps {
  items: ClarificationQuestion[];
  onChange: (items: ClarificationQuestion[]) => void;
  onCopyQuestions: () => void;
  questionsCopied: boolean;
}

export function QuestionsSection({
  items,
  onChange,
  onCopyQuestions,
  questionsCopied,
}: QuestionsSectionProps) {
  const [newQuestion, setNewQuestion] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const answeredCount = items.filter((q) => q.answered).length;

  const handleAdd = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `q-${Date.now()}`,
        topic: 'Custom Question',
        question: trimmed,
        options: [],
        linkedSource: 'Added manually',
        included: true,
        answered: false,
        answerNote: '',
      },
    ]);
    setNewQuestion('');
  };

  const handleSelectOption = (questionId: string, option: string) => {
    onChange(
      items.map((q) => {
        if (q.id !== questionId) return q;

        if (q.multiSelect) {
          const { nextNote, nextSelected } = toggleMultiSelectNote(
            q.answerNote,
            option,
            q.options ?? []
          );
          return {
            ...q,
            selectedOptions: nextSelected,
            selectedOption: undefined,
            answerNote: nextNote,
            answered: nextNote.trim().length > 0,
            included: true,
          };
        }

        const isSame = q.selectedOption === option && q.answerNote === option;
        if (isSame) {
          return {
            ...q,
            selectedOption: undefined,
            answerNote: '',
            answered: false,
          };
        }
        return {
          ...q,
          selectedOption: option,
          answerNote: option,
          answered: true,
          included: true,
        };
      })
    );
  };

  const handleAnswerInput = (questionId: string, value: string) => {
    onChange(
      items.map((q) => {
        if (q.id !== questionId) return q;
        if (q.multiSelect) {
          return {
            ...q,
            answerNote: value,
            selectedOptions: getMatchedPresetOptions(value, q.options ?? []),
            answered: value.trim().length > 0,
          };
        }
        const matchedOption = q.options?.find((opt) => opt === value);
        return {
          ...q,
          answerNote: value,
          selectedOption: matchedOption,
          answered: value.trim().length > 0,
        };
      })
    );
  };

  return (
    <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] hover:shadow-[0_6px_20px_rgba(52,91,255,0.08)] transition-all duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#101B3C]">
              <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
                05.
              </span>
              Quick Questions
            </h3>
            <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#687794]">
              {answeredCount} of {items.length} answered
            </span>
          </div>
          <p className="font-sans text-[12.5px] leading-[1.6] text-[#687794] mt-1">
            Tap a quick option or type a short answer, then copy to send to your client.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 font-sans text-[12px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
        >
          {questionsCopied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Copied Questions
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Questions
            </>
          )}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="font-sans text-[13px] text-[#687794] py-4">
          No open questions right now. Add your own question below if needed.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isEditing = editingId === item.id;
            const hasOptions = Boolean(item.options && item.options.length > 0);
            const isMulti = Boolean(item.multiSelect);
            const multiSelected = isMulti
              ? getMatchedPresetOptions(item.answerNote, item.options ?? [])
              : [];

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition-colors duration-200 ${
                  !item.included
                    ? 'border-[#DCE5F5] bg-[#F7F4ED]/50 opacity-60'
                    : item.answered
                      ? 'border-[#345BFF]/35 bg-[#EAF0FF]/55'
                      : 'border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <label className="inline-flex items-center gap-2 font-sans text-[12px] font-medium text-[#687794] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.included}
                        onChange={(e) =>
                          onChange(
                            items.map((q) =>
                              q.id === item.id
                                ? { ...q, included: e.target.checked }
                                : q
                            )
                          )
                        }
                        className="h-3.5 w-3.5 rounded border-[#DCE5F5] bg-[#FFFFFF] accent-[#345BFF] cursor-pointer"
                      />
                      <span className="font-mono text-[11.5px] font-medium text-[#345BFF]">
                        Q{idx + 1}
                      </span>
                      <span className="truncate">{item.topic}</span>
                    </label>

                    {isMulti && (
                      <>
                        <span aria-hidden="true" className="text-[#DCE5F5]">
                          ·
                        </span>
                        <span className="font-sans text-[11px] font-medium text-[#687794] whitespace-nowrap">
                          Select one or more
                        </span>
                      </>
                    )}

                    {item.answered && (
                      <>
                        <span aria-hidden="true" className="text-[#DCE5F5]">
                          ·
                        </span>
                        <span className="font-sans text-[11.5px] font-semibold text-[#007BA7] whitespace-nowrap">
                          Answered
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : item.id)}
                      aria-label={isEditing ? 'Done editing question' : 'Edit question'}
                      className="inline-flex items-center gap-1 px-2 py-1 font-sans text-[11.5px] font-medium text-[#687794] hover:text-[#345BFF] transition-colors duration-200 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      {isEditing ? 'Done' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(items.filter((q) => q.id !== item.id))}
                      aria-label={`Remove question ${idx + 1}`}
                      className="text-[#687794] hover:text-[#DC2626] p-1 transition-colors duration-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    aria-label={`Question ${idx + 1} text`}
                    value={item.question}
                    onChange={(e) =>
                      onChange(
                        items.map((q) =>
                          q.id === item.id ? { ...q, question: e.target.value } : q
                        )
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        setEditingId(null);
                      }
                    }}
                    className="w-full font-sans text-[13.5px] font-medium leading-[1.5] text-[#101B3C] bg-[#FFFFFF] border border-[#345BFF] rounded-lg px-3 py-2 focus:outline-none"
                  />
                ) : (
                  <p className="font-sans text-[14px] font-semibold leading-[1.45] text-[#101B3C]">
                    {item.question}
                  </p>
                )}

                {hasOptions && (
                  <div
                    role="group"
                    aria-label={`Options for ${item.topic}`}
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    {item.options!.map((option) => {
                      const isSelected = isMulti
                        ? multiSelected.includes(option)
                        : item.selectedOption === option || item.answerNote === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectOption(item.id, option)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-sans text-[12.5px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'bg-[#345BFF] text-white border-[#345BFF] shadow-[0_2px_8px_rgba(52,91,255,0.22)]'
                              : 'bg-[#FFFFFF] text-[#172442] border-[#DCE5F5] hover:border-[#345BFF]/55 hover:bg-[#EAF0FF]/70'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 shrink-0" />}
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2.5">
                  <input
                    type="text"
                    aria-label={`Answer for question ${idx + 1}`}
                    value={item.answerNote}
                    onChange={(e) => handleAnswerInput(item.id, e.target.value)}
                    placeholder={
                      isMulti
                        ? 'Select multiple options above or add extra requests (comma-separated)...'
                        : hasOptions
                          ? 'Or write your own short answer...'
                          : 'Write a short answer...'
                    }
                    className="w-full font-sans text-[12.5px] leading-[1.45] text-[#172442] bg-[#FFFFFF] border border-[#DCE5F5] rounded-lg px-3 py-1.5 placeholder:text-[#687794]/80 focus:outline-none focus:border-[#345BFF] transition-colors duration-200"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 pt-3.5 border-t border-[#DCE5F5] flex items-center gap-2">
        <input
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add a simple question..."
          className="flex-1 min-w-0 font-sans text-[12.5px] leading-[1.45] bg-[#F7F4ED] border border-[#DCE5F5] rounded-lg px-3 py-2 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:bg-[#FFFFFF] focus:border-[#345BFF] transition-colors duration-200"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newQuestion.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 font-sans text-[12px] font-semibold text-white bg-[#345BFF] border border-[#345BFF] rounded-lg hover:bg-[#2547DB] hover:border-[#2547DB] disabled:opacity-45 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
    </div>
  );
}
