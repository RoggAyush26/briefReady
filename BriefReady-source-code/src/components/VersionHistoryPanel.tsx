import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  GitCommitHorizontal,
  History,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { BriefRevision, ProjectBrief } from '../types/brief.ts';
import { compareBriefRevisions } from '../utils/briefDiff.ts';

interface VersionHistoryPanelProps {
  revisions: BriefRevision[];
  currentBrief: ProjectBrief;
  currentRawRequest: string;
  currentClientName: string;
  hasUnsavedChanges: boolean;
  nextVersionNumber: number;
  onSaveRevision: (label?: string) => void;
  onRestoreRevision: (revision: BriefRevision) => void;
  onDeleteRevision: (id: string) => void;
  onClearHistory: () => void;
}

function formatRevisionTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Saved snapshot';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function VersionHistoryPanel({
  revisions,
  currentBrief,
  currentRawRequest,
  currentClientName,
  hasUnsavedChanges,
  nextVersionNumber,
  onSaveRevision,
  onRestoreRevision,
  onDeleteRevision,
  onClearHistory,
}: VersionHistoryPanelProps) {
  const [labelInput, setLabelInput] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [restoredId, setRestoredId] = useState<string | null>(null);
  const [showAllRequestLines, setShowAllRequestLines] = useState(true);

  const orderedRevisions = useMemo(
    () => [...revisions].sort((a, b) => b.versionNumber - a.versionNumber),
    [revisions]
  );

  const [baseId, setBaseId] = useState<string>(() => {
    if (revisions.length >= 2) {
      return revisions[revisions.length - 2].id;
    }
    return revisions[0]?.id ?? '';
  });

  const [targetId, setTargetId] = useState<string>(() => {
    if (revisions.length >= 1) {
      return hasUnsavedChanges
        ? 'current'
        : revisions[revisions.length - 1].id;
    }
    return 'current';
  });

  // Keep selected comparison IDs valid as revisions are added/deleted
  useEffect(() => {
    if (revisions.length === 0) {
      setBaseId('');
      setTargetId('current');
      return;
    }

    const validIds = new Set(revisions.map((r) => r.id));
    if (!baseId || !validIds.has(baseId)) {
      const fallbackBase =
        revisions.length >= 2 && !hasUnsavedChanges
          ? revisions[revisions.length - 2].id
          : revisions[revisions.length - 1].id;
      setBaseId(fallbackBase);
    }

    if (targetId !== 'current' && !validIds.has(targetId)) {
      setTargetId(
        hasUnsavedChanges ? 'current' : revisions[revisions.length - 1].id
      );
    }
  }, [revisions, baseId, targetId, hasUnsavedChanges]);

  const currentDraftSnapshot: BriefRevision = useMemo(
    () => ({
      id: 'current',
      versionNumber: nextVersionNumber,
      label: 'Current working draft',
      createdAt: currentBrief.analyzedAt,
      rawRequest: currentRawRequest,
      clientName: currentClientName,
      brief: currentBrief,
    }),
    [currentBrief, currentRawRequest, currentClientName, nextVersionNumber]
  );

  const resolveSnapshot = (id: string): BriefRevision | null => {
    if (id === 'current') return currentDraftSnapshot;
    return revisions.find((r) => r.id === id) ?? null;
  };

  const baseSnapshot = resolveSnapshot(baseId);
  const targetSnapshot = resolveSnapshot(targetId);

  const comparison = useMemo(() => {
    if (!baseSnapshot || !targetSnapshot) return null;
    return compareBriefRevisions(baseSnapshot, targetSnapshot);
  }, [baseSnapshot, targetSnapshot]);

  const handleSave = () => {
    onSaveRevision(labelInput.trim() || undefined);
    setLabelInput('');
  };

  const handleCompareAgainstCurrent = (revisionId: string) => {
    setBaseId(revisionId);
    setTargetId('current');
  };

  const handleRestore = (revision: BriefRevision) => {
    onRestoreRevision(revision);
    setRestoredId(revision.id);
    window.setTimeout(() => setRestoredId(null), 1800);
  };

  const visibleRequestSegments = useMemo(() => {
    if (!comparison) return [];
    if (showAllRequestLines) return comparison.requestSegments;
    return comparison.requestSegments.filter((seg) => seg.type !== 'unchanged');
  }, [comparison, showAllRequestLines]);

  return (
    <div className="space-y-5">
      {/* Save Snapshot Bar */}
      <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#101B3C]">
              <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
                05.
              </span>
              Brief Version History
            </h3>
            <p className="font-sans text-[12.5px] text-[#687794] mt-0.5">
              Save snapshots before or after a client sends an updated email so you can
              see every added requirement, removed detail, and answered question.
            </p>
          </div>
          {revisions.length > 0 && (
            <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#007BA7] whitespace-nowrap shrink-0">
              {revisions.length} {revisions.length === 1 ? 'revision' : 'revisions'} saved
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSave();
              }
            }}
            placeholder={
              revisions.length === 0
                ? 'Optional note (e.g., Initial client email)'
                : 'Optional note (e.g., Client added booking page)'
            }
            className="flex-1 min-w-0 rounded-xl border border-[#DCE5F5] bg-[#FAF8F4] focus:bg-[#FFFFFF] focus:border-[#345BFF] px-3.5 py-2 font-sans text-[13px] text-[#172442] placeholder:text-[#687794]/80 focus:outline-none transition-colors duration-150"
          />
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#345BFF] hover:bg-[#2547DB] text-white font-sans text-[12.5px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Save as v{nextVersionNumber}
          </button>
        </div>
      </div>

      {/* Empty State or Saved Revisions + Comparison */}
      {revisions.length === 0 ? (
        <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-6 sm:p-8 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-[#EAF0FF] text-[#345BFF] inline-flex items-center justify-center mx-auto">
            <History className="w-5 h-5" />
          </div>
          <h4 className="font-display text-[15.5px] font-semibold text-[#101B3C]">
            No revisions saved yet
          </h4>
          <p className="font-sans text-[13px] leading-[1.6] text-[#687794] max-w-[48ch] mx-auto">
            Save the current brief as <strong className="text-[#101B3C]">v1</strong> before
            pasting a client’s follow-up message. Once saved, BriefReady will compare your
            old and new revisions side by side.
          </p>
        </div>
      ) : (
        <>
          {/* Revision Timeline List */}
          <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(52,91,255,0.04)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[#DCE5F5] bg-[#FAF8F4] flex items-center justify-between gap-2">
              <span className="font-mono text-[11.5px] font-medium text-[#687794]">
                Saved timeline
              </span>
              {revisions.length > 0 && (
                <div className="flex items-center gap-2">
                  {confirmClearAll ? (
                    <>
                      <span className="font-sans text-[11.5px] text-[#DC2626]">
                        Clear all revisions?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory();
                          setConfirmClearAll(false);
                        }}
                        className="font-sans text-[11.5px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Yes, clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="font-sans text-[11.5px] font-medium text-[#687794] hover:text-[#101B3C] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="font-sans text-[11.5px] font-medium text-[#687794] hover:text-[#DC2626] transition-colors cursor-pointer"
                    >
                      Clear history
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="divide-y divide-[#DCE5F5]">
              {orderedRevisions.map((rev) => {
                const isSelectedInDiff =
                  rev.id === baseId || rev.id === targetId;
                return (
                  <div
                    key={rev.id}
                    className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isSelectedInDiff ? 'bg-[#EAF0FF]/35' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold tabular-nums text-[#345BFF]">
                          <GitCommitHorizontal className="w-3.5 h-3.5" />
                          v{rev.versionNumber}
                        </span>
                        <span className="font-display text-[13.5px] font-semibold text-[#101B3C] truncate">
                          {rev.label}
                        </span>
                        <span aria-hidden="true" className="text-[#DCE5F5]">
                          ·
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#687794]">
                          {formatRevisionTime(rev.createdAt)}
                        </span>
                      </div>
                      <p className="font-sans text-[12px] text-[#687794] truncate">
                        {rev.brief.confirmedDetails.length} confirmed ·{' '}
                        {rev.brief.unclearWording.length} unclear ·{' '}
                        {rev.brief.missingDecisions.length} missing ·{' '}
                        {rev.brief.clarificationQuestions.filter((q) => q.answered).length}/
                        {rev.brief.clarificationQuestions.length} questions answered
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCompareAgainstCurrent(rev.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE5F5] bg-[#FFFFFF] hover:border-[#345BFF]/50 hover:bg-[#EAF0FF] font-sans text-[11.5px] font-medium text-[#345BFF] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Compare to draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRestore(rev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5F5] bg-[#FFFFFF] hover:border-[#101B3C]/30 hover:bg-[#FAF8F4] font-sans text-[11.5px] font-medium text-[#172442] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {restoredId === rev.id ? 'Restored' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRevision(rev.id)}
                        aria-label={`Delete revision v${rev.versionNumber}`}
                        className="p-1.5 rounded-lg text-[#687794] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Revision Comparison Workbench */}
          <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_2px_12px_rgba(52,91,255,0.04)] space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#DCE5F5]">
              <div>
                <h4 className="font-display text-[15px] font-semibold tracking-[-0.014em] text-[#101B3C]">
                  Compare Revisions
                </h4>
                <p className="font-sans text-[12px] text-[#687794] mt-0.5">
                  Pick any two snapshots—or compare a saved version with your current
                  working draft.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Compare base revision"
                  value={baseId}
                  onChange={(e) => setBaseId(e.target.value)}
                  className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3 py-1.5 font-sans text-[12px] font-medium text-[#172442] focus:outline-none focus:border-[#345BFF]"
                >
                  {orderedRevisions.map((rev) => (
                    <option key={rev.id} value={rev.id}>
                      v{rev.versionNumber} — {rev.label}
                    </option>
                  ))}
                  <option value="current">Current working draft</option>
                </select>

                <button
                  type="button"
                  aria-label="Swap compared revisions"
                  onClick={() => {
                    const prevBase = baseId;
                    setBaseId(targetId);
                    setTargetId(prevBase);
                  }}
                  className="p-1.5 rounded-lg border border-[#DCE5F5] bg-[#FFFFFF] hover:bg-[#EAF0FF] text-[#687794] hover:text-[#345BFF] transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>

                <select
                  aria-label="Compare target revision"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3 py-1.5 font-sans text-[12px] font-medium text-[#172442] focus:outline-none focus:border-[#345BFF]"
                >
                  <option value="current">
                    Current working draft{hasUnsavedChanges ? ' (modified)' : ''}
                  </option>
                  {orderedRevisions.map((rev) => (
                    <option key={rev.id} value={rev.id}>
                      v{rev.versionNumber} — {rev.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {comparison && (
              <>
                {/* Change Summary Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3.5 py-2.5">
                    <p className="font-mono text-[10.5px] text-[#687794]">Request text</p>
                    <p className="font-display text-[15px] font-semibold text-[#101B3C] mt-0.5">
                      {comparison.requestChanged ? 'Changed' : 'Unchanged'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCE5F5] bg-[#EAF0FF]/55 px-3.5 py-2.5">
                    <p className="font-mono text-[10.5px] text-[#345BFF]">Added items</p>
                    <p className="font-mono text-[15px] font-semibold tabular-nums text-[#101B3C] mt-0.5">
                      +{comparison.addedCount}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCE5F5] bg-[#FEF2F2]/65 px-3.5 py-2.5">
                    <p className="font-mono text-[10.5px] text-[#DC2626]">Removed items</p>
                    <p className="font-mono text-[15px] font-semibold tabular-nums text-[#101B3C] mt-0.5">
                      -{comparison.removedCount}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3.5 py-2.5">
                    <p className="font-mono text-[10.5px] text-[#007BA7]">Updates & answers</p>
                    <p className="font-mono text-[15px] font-semibold tabular-nums text-[#101B3C] mt-0.5">
                      {comparison.updatedCount}
                    </p>
                  </div>
                </div>

                {!comparison.hasAnyChange ? (
                  <div className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-4 py-6 text-center">
                    <p className="font-sans text-[13px] font-medium text-[#101B3C]">
                      No differences found between these two snapshots.
                    </p>
                    <p className="font-sans text-[12px] text-[#687794] mt-1">
                      Edit the client request or answer questions in the workspace, then
                      compare again.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Client Request Text Diff */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="font-display text-[13.5px] font-semibold text-[#101B3C]">
                          Client Request Message Diff
                        </h5>
                        {comparison.requestSegments.some(
                          (s) => s.type === 'unchanged'
                        ) && (
                          <button
                            type="button"
                            onClick={() => setShowAllRequestLines((v) => !v)}
                            className="font-sans text-[11.5px] font-medium text-[#345BFF] hover:underline cursor-pointer"
                          >
                            {showAllRequestLines
                              ? 'Show changes only'
                              : 'Show full message'}
                          </button>
                        )}
                      </div>

                      {!comparison.requestChanged ? (
                        <p className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3.5 py-2.5 font-sans text-[12.5px] text-[#687794]">
                          The pasted client request text is identical across both
                          versions.
                        </p>
                      ) : (
                        <div className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] divide-y divide-[#DCE5F5] overflow-hidden">
                          {visibleRequestSegments.map((seg, idx) => (
                            <div
                              key={idx}
                              className={`px-3.5 py-2.5 flex items-start gap-2.5 font-sans text-[13px] leading-[1.55] ${
                                seg.type === 'added'
                                  ? 'bg-[#EAF0FF]/75 text-[#101B3C]'
                                  : seg.type === 'removed'
                                    ? 'bg-[#FEF2F2]/80 text-[#991B1B]'
                                    : 'bg-[#FFFFFF] text-[#687794]'
                              }`}
                            >
                              <span
                                className={`font-mono text-[10.5px] font-semibold uppercase tracking-wide pt-0.5 shrink-0 ${
                                  seg.type === 'added'
                                    ? 'text-[#345BFF]'
                                    : seg.type === 'removed'
                                      ? 'text-[#DC2626]'
                                      : 'text-[#687794]'
                                }`}
                              >
                                {seg.type === 'added'
                                  ? '+ Added'
                                  : seg.type === 'removed'
                                    ? '- Removed'
                                    : 'Kept'}
                              </span>
                              <span
                                className={
                                  seg.type === 'removed' ? 'line-through' : ''
                                }
                              >
                                {seg.text}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Title Change */}
                    {comparison.titleChanged && (
                      <div className="rounded-lg border border-[#DCE5F5] bg-[#FAF8F4] px-3.5 py-2.5 font-sans text-[12.5px] text-[#172442]">
                        <span className="font-mono text-[11px] font-semibold text-[#345BFF] mr-2">
                          Title updated:
                        </span>
                        <span className="line-through text-[#687794] mr-2">
                          {comparison.baseTitle}
                        </span>
                        <span className="font-semibold text-[#101B3C]">
                          → {comparison.targetTitle}
                        </span>
                      </div>
                    )}

                    {/* Structured Brief Section Diff */}
                    {comparison.changes.length > 0 && (
                      <div className="space-y-2.5">
                        <h5 className="font-display text-[13.5px] font-semibold text-[#101B3C]">
                          Brief & Answer Changes
                        </h5>
                        <div className="rounded-lg border border-[#DCE5F5] bg-[#FFFFFF] divide-y divide-[#DCE5F5] overflow-hidden">
                          {comparison.changes.map((change, idx) => (
                            <div
                              key={idx}
                              className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                                  <span
                                    className={`font-semibold ${
                                      change.kind === 'added'
                                        ? 'text-[#345BFF]'
                                        : change.kind === 'removed'
                                          ? 'text-[#DC2626]'
                                          : 'text-[#007BA7]'
                                    }`}
                                  >
                                    {change.kind === 'added'
                                      ? '+ Added'
                                      : change.kind === 'removed'
                                        ? '- Removed'
                                        : '~ Updated'}
                                  </span>
                                  <span aria-hidden="true" className="text-[#DCE5F5]">
                                    ·
                                  </span>
                                  <span className="text-[#687794]">
                                    {change.section}
                                  </span>
                                </div>
                                <p
                                  className={`font-sans text-[13px] font-medium ${
                                    change.kind === 'removed'
                                      ? 'line-through text-[#687794]'
                                      : 'text-[#101B3C]'
                                  }`}
                                >
                                  {change.title}
                                </p>
                                {change.detail && (
                                  <p className="font-sans text-[12px] text-[#687794]">
                                    {change.detail}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
