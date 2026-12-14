import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  History,
  Mail,
  Plus,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { AiBriefChatbot } from './components/AiBriefChatbot.tsx';
import {
  ChecksPage,
  ExamplesPage,
  HomeDirectorySection,
  PAGE_PATHS,
  PAGE_TITLES,
  PrinciplesPage,
  type AppPage,
} from './components/BriefPages.tsx';
import {
  ConfirmedSection,
  DeliverablesSection,
  MissingSection,
  QuestionsSection,
  UnclearSection,
} from './components/BriefSectionViews.tsx';
import { RawRequestHighlighter } from './components/RawRequestHighlighter.tsx';
import { VersionHistoryPanel } from './components/VersionHistoryPanel.tsx';
import { SAMPLE_REQUESTS } from './data/sampleRequests.ts';
import type {
  BriefRevision,
  BriefSectionFilter,
  ClarificationQuestion,
  ConfirmedDetail,
  DeliverableItem,
  MissingDecision,
  ProjectBrief,
  UnclearWording,
} from './types/brief.ts';
import {
  formatBriefAsPlainText,
  formatClientQuestionsEmail,
} from './utils/exportBrief.ts';

const REVISIONS_STORAGE_KEY = 'briefready_revisions_v1';

function loadSavedRevisions(): BriefRevision[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REVISIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BriefRevision =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BriefRevision).id === 'string' &&
        typeof (item as BriefRevision).versionNumber === 'number' &&
        typeof (item as BriefRevision).rawRequest === 'string' &&
        Boolean((item as BriefRevision).brief)
    );
  } catch {
    return [];
  }
}

const BRAND_LOGO_URL = '/assets/aistudio/Brief_00120509.png';

function BriefLayersLogo({
  className = 'w-6 h-6',
  framed = false,
}: {
  className?: string;
  framed?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M24 27L6 18.5L24 10L42 18.5L24 27Z" fill="#345BFF" opacity="0.95" />
        <path d="M24 34L6 25.5L24 17L42 25.5L24 34Z" fill="#00D4FF" opacity="0.9" />
        <path d="M24 41L6 32.5L24 24L42 32.5L24 41Z" fill="#101B3C" opacity="0.9" />
      </svg>
    );
  }

  return (
    <span
      className={`${className} inline-flex items-center justify-center overflow-hidden bg-[#FFFFFF] ${
        framed ? 'rounded-lg ring-1 ring-[#DCE5F5]' : 'rounded-md'
      }`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt="BriefReady logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain scale-[2.3] -translate-y-[2.5%] select-none pointer-events-none"
      />
    </span>
  );
}

function resolvePageFromLocation(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '');

  if (path === '/workspace' || hash === 'workspace') return 'workspace';
  if (path === '/examples' || hash === 'examples') return 'examples';
  if (path === '/principles' || hash === 'principles') return 'principles';
  if (path === '/checks' || hash === 'checks') return 'checks';
  return 'home';
}

export default function App() {
  const [rawRequest, setRawRequest] = useState<string>(SAMPLE_REQUESTS[0].text);
  const [clientName, setClientName] = useState<string>(SAMPLE_REQUESTS[0].clientName);
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [sectionFilter, setSectionFilter] = useState<BriefSectionFilter>('all');
  const [viewFormat, setViewFormat] = useState<'brief' | 'plain'>('brief');
  const [highlightedPhrase, setHighlightedPhrase] = useState<string | null>(null);
  const [activePrinciple, setActivePrinciple] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<AppPage>(() => resolvePageFromLocation());

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);
  const [copiedQuestions, setCopiedQuestions] = useState<boolean>(false);
  const [showAiChat, setShowAiChat] = useState<boolean>(false);

  const [showPublishModal, setShowPublishModal] = useState<boolean>(false);
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copiedPublishedUrl, setCopiedPublishedUrl] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [publishedViewBrief, setPublishedViewBrief] = useState<ProjectBrief | null>(null);
  const [publishedViewLoading, setPublishedViewLoading] = useState<boolean>(false);
  const [publishedViewError, setPublishedViewError] = useState<string | null>(null);

  const [revisions, setRevisions] = useState<BriefRevision[]>(() =>
    loadSavedRevisions()
  );
  const [savedRevisionNotice, setSavedRevisionNotice] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const skipNextAnalyzeRef = useRef<boolean>(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const publishedId = params.get('brief');
    if (!publishedId) return;

    setPublishedViewLoading(true);
    fetch(`/api/brief/published/${encodeURIComponent(publishedId)}`)
      .then(async (res) => {
        const data = (await res.json()) as { brief?: ProjectBrief; error?: string };
        if (!res.ok || !data.brief) {
          throw new Error(data.error || 'Published brief not found.');
        }
        setPublishedViewBrief(data.brief);
      })
      .catch((err: unknown) => {
        setPublishedViewError(
          err instanceof Error ? err.message : 'Unable to load published brief.'
        );
      })
      .finally(() => {
        setPublishedViewLoading(false);
      });
  }, []);

  const runAnalysis = useCallback(async (textToAnalyze: string, nameToUse?: string) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setBrief(null);
      setErrorMessage(null);
      return;
    }

    if (trimmed.length < 15) {
      setErrorMessage('Enter at least a short sentence (15+ characters) to analyze.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/brief/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: trimmed,
          clientName: nameToUse?.trim() || undefined,
        }),
      });

      const data = (await response.json()) as { brief?: ProjectBrief; error?: string };

      if (!response.ok || !data.brief) {
        setErrorMessage(data.error || 'Could not analyze request.');
        return;
      }

      setBrief(data.brief);
    } catch {
      setErrorMessage('Unable to connect to the BriefReady analyzer.');
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVISIONS_STORAGE_KEY, JSON.stringify(revisions));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [revisions]);

  useEffect(() => {
    if (skipNextAnalyzeRef.current) {
      skipNextAnalyzeRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void runAnalysis(rawRequest, clientName);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [rawRequest, clientName, runAnalysis]);

  useEffect(() => {
    const handlePopState = () => {
      setActivePage(resolvePageFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[activePage];
  }, [activePage]);

  const wordCount = useMemo(() => {
    const trimmed = rawRequest.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [rawRequest]);

  const navigateTo = useCallback(
    (page: AppPage, options?: { focusInput?: boolean }) => {
      const targetPath = PAGE_PATHS[page];
      if (window.location.pathname !== targetPath || window.location.search) {
        window.history.pushState({ page }, '', targetPath);
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (page === 'workspace' && options?.focusInput) {
        window.setTimeout(() => {
          textareaRef.current?.focus();
        }, 120);
      }
    },
    []
  );

  const handleSelectSample = (text: string, name = '') => {
    setRawRequest(text);
    setClientName(name);
    setHighlightedPhrase(null);
    setSectionFilter('all');
    setViewFormat('brief');
    navigateTo('workspace');
  };

  const handleClearScope = () => {
    setRawRequest('');
    setClientName('');
    setBrief(null);
    setErrorMessage(null);
    setHighlightedPhrase(null);
    textareaRef.current?.focus();
  };

  const handleCopyBrief = async () => {
    if (!brief) return;
    const text = formatBriefAsPlainText(brief);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      setErrorMessage('Clipboard access was denied by your browser.');
    }
  };

  const handleCopyQuestions = async () => {
    if (!brief) return;
    const text = formatClientQuestionsEmail(brief);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      window.setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      setErrorMessage('Clipboard access was denied by your browser.');
    }
  };

  const handlePublishBrief = async () => {
    if (!brief) return;
    setIsPublishing(true);
    setPublishError(null);
    try {
      const response = await fetch('/api/brief/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) {
        setPublishError(data.error || 'Could not publish brief.');
        return;
      }
      setPublishedUrl(`${window.location.origin}/?brief=${data.id}`);
    } catch {
      setPublishError('Unable to reach server to publish brief.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyPublishedUrl = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopiedPublishedUrl(true);
      window.setTimeout(() => setCopiedPublishedUrl(false), 2000);
    } catch {
      setPublishError('Clipboard access was denied by your browser.');
    }
  };

  const handleDownloadBriefFile = () => {
    if (!brief) return;
    const text = formatBriefAsPlainText(brief);
    const slug = brief.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug || 'project-brief'}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const updateConfirmed = (confirmedDetails: ConfirmedDetail[]) => {
    setBrief((prev) => (prev ? { ...prev, confirmedDetails } : null));
  };

  const updateUnclear = (unclearWording: UnclearWording[]) => {
    setBrief((prev) => (prev ? { ...prev, unclearWording } : null));
  };

  const updateMissing = (missingDecisions: MissingDecision[]) => {
    setBrief((prev) => (prev ? { ...prev, missingDecisions } : null));
  };

  const updateDeliverables = (deliverables: DeliverableItem[]) => {
    setBrief((prev) => (prev ? { ...prev, deliverables } : null));
  };

  const updateQuestions = (clarificationQuestions: ClarificationQuestion[]) => {
    setBrief((prev) => (prev ? { ...prev, clarificationQuestions } : null));
  };

  const nextVersionNumber = useMemo(() => {
    if (revisions.length === 0) return 1;
    return Math.max(...revisions.map((r) => r.versionNumber)) + 1;
  }, [revisions]);

  const latestRevision =
    revisions.length > 0 ? revisions[revisions.length - 1] : null;

  const hasUnsavedChanges = useMemo(() => {
    if (!brief) return false;
    if (!latestRevision) return true;
    if (rawRequest.trim() !== latestRevision.rawRequest.trim()) return true;
    return JSON.stringify(brief) !== JSON.stringify(latestRevision.brief);
  }, [brief, latestRevision, rawRequest]);

  const handleSaveRevision = (customLabel?: string) => {
    if (!brief) return;
    const versionNumber = nextVersionNumber;
    const snapshotBrief = JSON.parse(JSON.stringify(brief)) as ProjectBrief;
    const defaultLabel =
      versionNumber === 1
        ? 'Initial request'
        : rawRequest.trim() !== latestRevision?.rawRequest.trim()
          ? 'Updated client request'
          : 'Brief & answers updated';

    const newRevision: BriefRevision = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      versionNumber,
      label: customLabel?.trim() || defaultLabel,
      createdAt: new Date().toISOString(),
      rawRequest,
      clientName,
      brief: snapshotBrief,
    };

    setRevisions((prev) => [...prev.slice(-24), newRevision]);
    setSavedRevisionNotice(versionNumber);
    window.setTimeout(() => setSavedRevisionNotice(null), 1800);
  };

  const handleRestoreRevision = (revision: BriefRevision) => {
    skipNextAnalyzeRef.current = true;
    setRawRequest(revision.rawRequest);
    setClientName(revision.clientName);
    setBrief(JSON.parse(JSON.stringify(revision.brief)) as ProjectBrief);
    setHighlightedPhrase(null);
    setErrorMessage(null);
  };

  const handleDeleteRevision = (id: string) => {
    setRevisions((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearHistory = () => {
    setRevisions([]);
  };

  const confirmedCount = brief?.confirmedDetails.length ?? 0;
  const unclearOpenCount =
    brief?.unclearWording.filter((u) => !u.resolved).length ?? 0;
  const missingOpenCount =
    brief?.missingDecisions.filter((m) => !m.resolved).length ?? 0;
  const questionCount = brief?.clarificationQuestions.length ?? 0;

  const mailtoHref = useMemo(() => {
    if (!brief) return '#';
    const subject = `Quick questions before we scope — ${brief.title}`;
    const body = formatClientQuestionsEmail(brief);
    return `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [brief, recipientEmail]);

  if (publishedViewLoading || publishedViewError || publishedViewBrief) {
    return (
      <div className="min-h-screen bg-[#F2ECE1] text-[#172442] px-4 sm:px-8 py-8">
        <div className="max-w-4xl mx-auto rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-10 shadow-[0_12px_36px_rgba(52,91,255,0.08)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DCE5F5]">
            <div className="inline-flex items-center gap-2.5">
              <BriefLayersLogo className="w-7 h-7" framed />
              <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#101B3C]">
                BriefReady
              </span>
              <span className="font-mono text-[11.5px] font-medium text-[#345BFF]">
                · Published Client Brief
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setPublishedViewBrief(null);
                setPublishedViewError(null);
                navigateTo('workspace');
              }}
              className="px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 cursor-pointer"
            >
              Open in Workbench
            </button>
          </div>

          {publishedViewLoading ? (
            <p className="type-body text-[#687794]">Loading published brief...</p>
          ) : publishedViewError ? (
            <p className="font-sans text-[14px] text-[#DC2626] font-medium">{publishedViewError}</p>
          ) : publishedViewBrief ? (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[11px] text-[#687794] mb-1">
                  {publishedViewBrief.id}
                </p>
                <h1 className="type-doc-title text-[#101B3C]">
                  {publishedViewBrief.title}
                </h1>
                <p className="mt-2 font-sans text-[13.5px] leading-[1.6] text-[#687794]">
                  <span className="font-mono text-[11.5px] text-[#345BFF] mr-1.5">
                    Original ask ·
                  </span>
                  <span className="font-serif italic text-[18px] leading-[1.35] text-[#101B3C]">
                    “{publishedViewBrief.rawRequest}”
                  </span>
                </p>
              </div>

              <div className="space-y-2.5">
                <h2 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#101B3C]">
                  <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
                    01.
                  </span>
                  Confirmed Requirements
                </h2>
                <ul className="space-y-2 font-sans text-[13.5px] leading-[1.6] text-[#172442]">
                  {publishedViewBrief.confirmedDetails.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg bg-[#EAF0FF]/65 border border-[#DCE5F5] px-4 py-2.5"
                    >
                      {item.statement}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <h2 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#101B3C]">
                  <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
                    02.
                  </span>
                  Quick Client Questions
                </h2>
                <ol className="space-y-2 font-sans text-[13.5px] leading-[1.6] text-[#172442]">
                  {publishedViewBrief.clarificationQuestions
                    .filter((q) => q.included)
                    .map((q, idx) => (
                      <li
                        key={q.id}
                        className="rounded-lg bg-[#EAF0FF]/65 border border-[#DCE5F5] px-4 py-2.5 space-y-1"
                      >
                        <div>
                          <span className="font-mono text-[11.5px] text-[#345BFF] font-medium mr-2">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-[#101B3C]">
                            {q.question}
                          </span>
                        </div>
                        {q.answerNote.trim() ? (
                          <p className="font-sans text-[12.5px] text-[#007BA7] font-medium pl-6">
                            Answer: {q.answerNote.trim()}
                          </p>
                        ) : q.options && q.options.length > 0 ? (
                          <p className="font-sans text-[12px] text-[#687794] pl-6">
                            Options: {q.options.join(' · ')}
                          </p>
                        ) : null}
                      </li>
                    ))}
                </ol>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      id="top"
      className="min-h-screen bg-[#F2ECE1] text-[#172442]"
    >
      {/* Clean White Navbar with Midnight Blue Text & Electric Cobalt Actions */}
      <header className="sticky top-0 z-30 w-full bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#DCE5F5] shadow-[0_1px_14px_rgba(16,27,60,0.05)]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center shrink-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home');
              }}
              className="inline-flex items-center gap-2.5 font-display text-[17px] font-semibold tracking-[-0.02em] text-[#101B3C] hover:text-[#345BFF] transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              <BriefLayersLogo className="w-8 h-8 shrink-0" />
              <span>BriefReady</span>
            </a>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex items-center justify-center gap-1 sm:gap-1.5 px-2 overflow-x-auto max-w-full"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'workspace', label: 'Workspace' },
                { id: 'examples', label: 'Examples' },
                { id: 'principles', label: 'Principles' },
                { id: 'checks', label: 'What it Checks' },
              ] as Array<{ id: AppPage; label: string }>
            ).map((item) => {
              const isActive = activePage === item.id;
              return (
                <a
                  key={item.id}
                  href={PAGE_PATHS[item.id]}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.id);
                  }}
                  className={`px-3 sm:px-4 py-1.5 rounded-full font-sans text-[13px] transition-all duration-200 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#EAF0FF] text-[#345BFF] border border-[#DCE5F5] font-semibold'
                      : 'text-[#101B3C] font-medium hover:bg-[#F7F4ED] hover:text-[#345BFF] border border-transparent'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('workspace', { focusInput: true })}
              className="px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full shadow-[0_4px_12px_rgba(52,91,255,0.22)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Paste Request
            </button>
          </div>
        </div>
      </header>

      <div className="px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        <main className="max-w-[1360px] mx-auto space-y-6">
          {activePage === 'home' && (
            <>
              {/* Hero Card with Subtle Ice Blue Glow */}
              <section className="rounded-3xl bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F3] to-[#EAF0FF]/80 text-[#172442] border border-[#DCE5F5] overflow-hidden shadow-[0_14px_40px_rgba(52,91,255,0.08)]">
                {/* Hero Body: Compact Logo + Headline + Prominent CTA + Mini Before/After Example */}
                <div className="px-6 sm:px-10 py-8 sm:py-12 flex flex-col xl:flex-row items-center justify-between gap-8">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 lg:gap-8 flex-1 min-w-0">
                    <div className="w-36 h-36 sm:w-44 sm:h-44 shrink-0 rounded-full bg-[#FFFFFF] border border-[#DCE5F5] ring-4 ring-[#B9F2FF]/70 flex items-center justify-center shadow-[0_8px_24px_rgba(52,91,255,0.10)] overflow-hidden">
                      <BriefLayersLogo className="w-28 h-28 sm:w-36 sm:h-36 rounded-full" />
                    </div>

                    <div className="max-w-xl text-center sm:text-left">
                      <h1 className="type-hero text-[#101B3C] text-balance">
                        Calm Clarity
                        <span className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                          <BriefLayersLogo className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" framed />
                          <span>
                            for{' '}
                            <em className="font-serif italic font-normal text-[#345BFF] tracking-[-0.01em] text-[1.12em]">
                              Messy Briefs.
                            </em>
                          </span>
                        </span>
                      </h1>

                      <p className="mt-4 type-body text-[#687794] max-w-[48ch]">
                        Paste any vague client email or chat message. BriefReady separates
                        confirmed facts from unclear wording and missing decisions—without
                        guessing or inventing scope.
                      </p>

                      <div className="mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                        <button
                          type="button"
                          onClick={() => navigateTo('workspace', { focusInput: true })}
                          className="inline-flex items-center gap-2.5 px-6 py-3 font-sans text-[14px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full shadow-[0_8px_22px_rgba(52,91,255,0.28)] hover:shadow-[0_12px_28px_rgba(52,91,255,0.36)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" />
                          Draft a Brief Now
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo('examples')}
                          className="inline-flex items-center gap-2 px-5 py-3 font-sans text-[13.5px] font-medium text-[#345BFF] bg-[#EAF0FF] hover:bg-[#DCE5F5] border border-[#DCE5F5] rounded-full transition-colors duration-200 cursor-pointer whitespace-nowrap"
                        >
                          View Examples
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Small Example: Messy Brief -> Clear Brief */}
                  <div className="w-full xl:w-[376px] shrink-0 rounded-2xl border border-[#DCE5F5] bg-[#FFFFFF] p-4 shadow-[0_6px_20px_rgba(52,91,255,0.06)]">
                    <div className="flex items-center justify-between font-sans text-[12px] font-semibold text-[#345BFF] pb-2.5 border-b border-[#DCE5F5]">
                      <span>How it works in 10 seconds</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectSample(
                            SAMPLE_REQUESTS[0].text,
                            SAMPLE_REQUESTS[0].clientName
                          )
                        }
                        className="font-medium text-[#101B3C] hover:text-[#345BFF] underline underline-offset-3 transition-colors duration-200 cursor-pointer"
                      >
                        Try live
                      </button>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      <div className="rounded-lg bg-[#EAF0FF] border border-[#DCE5F5] px-3.5 py-2.5">
                        <p className="font-mono text-[10.5px] font-medium text-[#687794]">
                          Messy client message
                        </p>
                        <p className="font-serif italic text-[18px] leading-[1.3] text-[#101B3C] mt-1">
                          “Build a modern website quickly”
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#101B3C] border border-[#1E2E5C] px-3.5 py-3 font-sans text-[12.5px] leading-[1.55] space-y-1.5">
                        <p className="font-mono text-[11px] font-medium text-[#00D4FF]">
                          Clear BriefReady breakdown
                        </p>
                        <p className="text-[#B9F2FF]">
                          <span className="font-semibold">Confirmed:</span> Website deliverable
                        </p>
                        <p className="text-[#EAF0FF]">
                          <span className="font-semibold">Unclear:</span> “modern”, “quickly”
                        </p>
                        <p className="text-[#DCE5F5]">
                          <span className="font-semibold">Missing:</span> Pages, features, date & budget
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hero Bottom Sample Strip */}
                <div className="px-6 sm:px-10 py-3.5 bg-[#EAF0FF]/75 border-t border-[#DCE5F5] flex flex-wrap items-center gap-2.5">
                  <span className="font-sans text-[12.5px] font-semibold text-[#101B3C] mr-1">
                    Try sample:
                  </span>
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample.text, sample.clientName)}
                      className="px-3.5 py-1.5 font-sans text-[12px] font-medium text-[#172442] bg-[#FFFFFF] hover:bg-[#345BFF] hover:text-white border border-[#DCE5F5] hover:border-[#345BFF] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </section>

              <HomeDirectorySection onNavigate={navigateTo} />
            </>
          )}

          {activePage === 'workspace' && (
          <section
            id="workspace"
            ref={workspaceRef}
            className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] shadow-[0_10px_34px_rgba(52,91,255,0.06)] p-5 sm:p-8"
          >
            {/* Workbench Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#DCE5F5]">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] font-medium text-[#345BFF] mb-2">
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo('home');
                    }}
                    className="hover:underline"
                  >
                    Home
                  </a>{' '}
                  / Workspace
                </p>
                <h1 className="type-section-heading text-[#101B3C] text-balance">
                  Turn a request into an editable brief
                </h1>
                <p className="mt-2.5 type-body text-[#687794] max-w-[60ch]">
                  Paste a client email, Slack note, or message. BriefReady keeps facts
                  strictly tied to what was written, flags ambiguous phrasing, and lists
                  every missing decision before you estimate or build.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample.text, sample.clientName)}
                    className={`px-3.5 py-1.5 rounded-full border font-sans text-[12px] transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                      rawRequest.trim() === sample.text.trim()
                        ? 'bg-[#345BFF] text-white border-[#345BFF] font-semibold'
                        : 'bg-[#EAF0FF] text-[#172442] border-[#DCE5F5] font-medium hover:bg-[#DCE5F5] hover:text-[#101B3C]'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClearScope}
                  className="px-3.5 py-1.5 rounded-full border border-[#DCE5F5] bg-[#FFFFFF] font-sans text-[12px] font-medium text-[#687794] hover:text-[#172442] hover:border-[#687794] transition-colors duration-200 whitespace-nowrap cursor-pointer"
                >
                  Clear scope
                </button>
              </div>
            </div>

            {/* 2-Column Workspace Grid */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Raw Input + Quoted Verbatim (Pale Blue Panels) */}
              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-2xl border border-[#DCE5F5] bg-[#EAF0FF]/65 p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h3 className="font-display text-[14.5px] font-semibold tracking-[-0.012em] text-[#101B3C]">
                      <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-1.5">
                        1.
                      </span>
                      Paste Client Request
                    </h3>
                    <button
                      type="button"
                      onClick={handleClearScope}
                      className="font-sans text-[12px] font-medium text-[#687794] hover:text-[#345BFF] transition-colors duration-200 cursor-pointer"
                    >
                      Clear input
                    </button>
                  </div>

                  <textarea
                    ref={textareaRef}
                    rows={5}
                    aria-label="Paste client request"
                    value={rawRequest}
                    onChange={(e) => setRawRequest(e.target.value)}
                    placeholder="Paste any client email, chat message, or project ask..."
                    className="w-full rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-3.5 font-sans text-[13.75px] leading-[1.68] text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:border-[#345BFF] transition-colors duration-200 resize-y"
                  />

                  {errorMessage && (
                    <p role="alert" className="mt-2 font-sans text-[12px] font-medium text-[#DC2626]">
                      {errorMessage}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2 type-meta text-[#687794]">
                    <span>
                      {wordCount} {wordCount === 1 ? 'word' : 'words'} pasted
                    </span>
                    <div className="flex items-center gap-3">
                      {isAnalyzing && (
                        <span className="text-[#345BFF] font-medium">
                          Updating brief...
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAiChat(true)}
                        className="inline-flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[#345BFF] hover:text-[#2547DB] transition-colors duration-200 cursor-pointer whitespace-nowrap"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        Ask Briefora AI
                      </button>
                    </div>
                  </div>

                  {brief &&
                    latestRevision &&
                    rawRequest.trim() !== latestRevision.rawRequest.trim() && (
                      <div className="mt-3 rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-sans text-[12px] font-medium text-[#101B3C]">
                          Request edited since v{latestRevision.versionNumber}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSectionFilter('history');
                              setViewFormat('brief');
                            }}
                            className="font-sans text-[11.5px] font-semibold text-[#345BFF] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Compare
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveRevision()}
                            className="px-2.5 py-1 rounded-lg bg-[#345BFF] hover:bg-[#2547DB] font-sans text-[11.5px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Save v{nextVersionNumber}
                          </button>
                        </div>
                      </div>
                    )}
                </div>

                <div className="rounded-2xl border border-[#DCE5F5] bg-[#EAF0FF]/65 p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h3 className="font-display text-[13.5px] font-semibold tracking-[-0.01em] text-[#101B3C]">
                      Original Request (Quoted Verbatim)
                    </h3>
                    <span className="font-mono text-[11px] text-[#687794] whitespace-nowrap">
                      No assumptions added
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-3.5">
                    <RawRequestHighlighter
                      text={rawRequest}
                      confirmedItems={brief?.confirmedDetails ?? []}
                      unclearItems={brief?.unclearWording ?? []}
                      onSelectPhrase={(phrase) => {
                        setHighlightedPhrase(phrase);
                        setSectionFilter('confirmed-unclear');
                        setViewFormat('brief');
                      }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 font-sans text-[11.5px] text-[#687794]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#B9F2FF]/60 border border-[#0099CC]/60" />
                      Confirmed in text
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#EAF0FF] border border-[#345BFF]/55" />
                      Unclear wording
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Editable Project Brief (Typeset Document Workspace) */}
              <div className="lg:col-span-8 rounded-2xl border border-[#DCE5F5] bg-[#F6F2EA] p-4 sm:p-6">
                {!brief ? (
                  <div className="py-14 text-center">
                    <p className="font-display text-[18px] font-semibold tracking-[-0.015em] text-[#101B3C]">
                      Paste a client request on the left to build a structured brief
                    </p>
                    <p className="font-sans text-[14px] leading-[1.65] text-[#687794] mt-2 max-w-[46ch] mx-auto">
                      BriefReady extracts confirmed facts verbatim, highlights unclear phrasing, and lists missing decisions before you estimate.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSample(
                          SAMPLE_REQUESTS[0].text,
                          SAMPLE_REQUESTS[0].clientName
                        )
                      }
                      className="mt-5 px-5 py-2.5 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 cursor-pointer"
                    >
                      Load “Build a modern website quickly”
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Brief Title + Actions (Document Header) */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#DCE5F5]">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[11px] text-[#687794] mb-1">
                          {brief.id} · {brief.clientContext}
                        </p>
                        <input
                          type="text"
                          aria-label="Project brief title"
                          value={brief.title}
                          onChange={(e) =>
                            setBrief({ ...brief, title: e.target.value })
                          }
                          className="w-full type-doc-title text-[#101B3C] bg-transparent border border-transparent hover:border-[#DCE5F5] focus:border-[#345BFF] focus:bg-[#FFFFFF] rounded px-2 py-0.5 -mx-2 focus:outline-none transition-colors duration-200"
                        />
                        <p className="mt-1.5 type-meta text-[#687794]">
                          {confirmedCount} Confirmed · {unclearOpenCount} Unclear ·{' '}
                          {missingOpenCount} Missing · {questionCount} Client Questions
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSaveRevision()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 font-sans text-[12px] font-medium text-[#172442] bg-[#FFFFFF] hover:bg-[#EAF0FF] border border-[#DCE5F5] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
                        >
                          {savedRevisionNotice !== null ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#007BA7]" />
                              Saved v{savedRevisionNotice}
                            </>
                          ) : (
                            <>
                              <History className="w-3.5 h-3.5 text-[#345BFF]" />
                              Save v{nextVersionNumber}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyQuestions}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 font-sans text-[12px] font-medium text-[#345BFF] bg-[#EAF0FF] border border-[#DCE5F5] rounded-full hover:bg-[#DCE5F5] transition-colors duration-200 whitespace-nowrap cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-[#345BFF]" />
                          {copiedQuestions
                            ? 'Questions Copied'
                            : 'Share Client Questions'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 font-sans text-[12px] font-medium text-[#172442] bg-[#FFFFFF] hover:bg-[#EAF0FF] border border-[#DCE5F5] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
                        >
                          {copiedBrief ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#007BA7]" />
                              Copied Brief
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#345BFF]" />
                              Copy Brief
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPublishedUrl(null);
                            setPublishError(null);
                            setShowPublishModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 font-sans text-[12px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full shadow-[0_4px_14px_rgba(52,91,255,0.22)] transition-colors duration-200 whitespace-nowrap cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send / Publish
                        </button>
                      </div>
                    </div>

                    {/* Section Filter Tabs & Format Switch */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div
                        role="tablist"
                        aria-label="Brief sections"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {(
                          [
                            { id: 'all', label: 'All Sections' },
                            { id: 'confirmed-unclear', label: 'Confirmed & Unclear' },
                            { id: 'missing', label: 'Missing Decisions' },
                            { id: 'deliverables', label: 'Deliverables' },
                            { id: 'questions', label: 'Questions' },
                            {
                              id: 'history',
                              label:
                                revisions.length > 0
                                  ? `History (${revisions.length})`
                                  : 'History',
                            },
                          ] as Array<{ id: BriefSectionFilter; label: string }>
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={sectionFilter === tab.id}
                            onClick={() => {
                              setSectionFilter(tab.id);
                              setViewFormat('brief');
                            }}
                            className={`px-3 py-1.5 rounded-full border font-sans text-[12px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                              sectionFilter === tab.id && viewFormat === 'brief'
                                ? 'bg-[#345BFF] text-white border-[#345BFF]'
                                : 'bg-[#FFFFFF] text-[#687794] border-[#DCE5F5] hover:text-[#172442]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-full bg-[#EAF0FF] border border-[#DCE5F5]">
                        <button
                          type="button"
                          onClick={() => setViewFormat('brief')}
                          className={`px-3 py-1 rounded-full font-sans text-[12px] transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                            viewFormat === 'brief'
                              ? 'bg-[#345BFF] text-white font-semibold'
                              : 'text-[#172442] font-medium hover:text-[#345BFF]'
                          }`}
                        >
                          Brief
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewFormat('plain')}
                          className={`px-3 py-1 rounded-full font-sans text-[12px] transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                            viewFormat === 'plain'
                              ? 'bg-[#345BFF] text-white font-semibold'
                              : 'text-[#172442] font-medium hover:text-[#345BFF]'
                          }`}
                        >
                          Plain text
                        </button>
                      </div>
                    </div>

                    {/* Brief Content Area */}
                    {viewFormat === 'plain' ? (
                      <div className="mt-5 rounded-xl border border-[#DCE5F5] bg-[#FFFFFF] p-5">
                        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-[#DCE5F5]">
                          <span className="font-mono text-[11.5px] font-medium text-[#687794]">
                            Plain-text brief output
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyBrief}
                            className="font-sans text-[12px] font-semibold text-[#345BFF] hover:text-[#2547DB] transition-colors duration-200 cursor-pointer"
                          >
                            {copiedBrief ? 'Copied' : 'Copy plain text'}
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-[1.7] text-[#172442]">
                          {formatBriefAsPlainText(brief)}
                        </pre>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-5">
                        {(sectionFilter === 'all' ||
                          sectionFilter === 'confirmed-unclear') && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                            <ConfirmedSection
                              items={brief.confirmedDetails}
                              onChange={updateConfirmed}
                            />
                            <UnclearSection
                              items={brief.unclearWording}
                              highlightedPhrase={highlightedPhrase}
                              onChange={updateUnclear}
                            />
                          </div>
                        )}

                        {(sectionFilter === 'all' || sectionFilter === 'missing') && (
                          <MissingSection
                            items={brief.missingDecisions}
                            onChange={updateMissing}
                          />
                        )}

                        {(sectionFilter === 'all' ||
                          sectionFilter === 'deliverables') && (
                          <DeliverablesSection
                            items={brief.deliverables}
                            onChange={updateDeliverables}
                          />
                        )}

                        {(sectionFilter === 'all' ||
                          sectionFilter === 'questions') && (
                          <QuestionsSection
                            items={brief.clarificationQuestions}
                            onChange={updateQuestions}
                            onCopyQuestions={handleCopyQuestions}
                            questionsCopied={copiedQuestions}
                          />
                        )}

                        {sectionFilter === 'history' && (
                          <VersionHistoryPanel
                            revisions={revisions}
                            currentBrief={brief}
                            currentRawRequest={rawRequest}
                            currentClientName={clientName}
                            hasUnsavedChanges={hasUnsavedChanges}
                            nextVersionNumber={nextVersionNumber}
                            onSaveRevision={handleSaveRevision}
                            onRestoreRevision={handleRestoreRevision}
                            onDeleteRevision={handleDeleteRevision}
                            onClearHistory={handleClearHistory}
                          />
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
          )}

          {activePage === 'examples' && (
            <ExamplesPage
              onSelectSample={handleSelectSample}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'principles' && (
            <PrinciplesPage
              activePrinciple={activePrinciple}
              onTogglePrinciple={(index) =>
                setActivePrinciple((prev) => (prev === index ? null : index))
              }
              onNavigate={navigateTo}
              renderLogo={(className, framed) => (
                <BriefLayersLogo className={className} framed={framed} />
              )}
            />
          )}

          {activePage === 'checks' && <ChecksPage onNavigate={navigateTo} />}
        </main>

        {/* Footer */}
        <footer className="max-w-[1360px] mx-auto rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] px-6 sm:px-8 py-6 shadow-[0_6px_22px_rgba(52,91,255,0.05)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 font-sans text-[12.5px] text-[#687794]">
              <span className="inline-flex items-center gap-2 font-display font-semibold tracking-[-0.015em] text-[#101B3C]">
                <BriefLayersLogo className="w-5 h-5 shrink-0" framed />
                BriefReady
              </span>
              <span aria-hidden="true" className="text-[#DCE5F5]">
                ·
              </span>
              <span>© 2026 BriefReady</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex flex-wrap items-center gap-3 font-sans text-[12px] text-[#687794]">
                {(
                  [
                    { id: 'home', label: 'Home' },
                    { id: 'workspace', label: 'Workspace' },
                    { id: 'examples', label: 'Examples' },
                    { id: 'principles', label: 'Principles' },
                    { id: 'checks', label: 'Checks' },
                  ] as Array<{ id: AppPage; label: string }>
                ).map((item) => (
                  <a
                    key={item.id}
                    href={PAGE_PATHS[item.id]}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(item.id);
                    }}
                    className={`transition-colors duration-200 whitespace-nowrap ${
                      activePage === item.id
                        ? 'text-[#345BFF] font-semibold'
                        : 'hover:text-[#101B3C]'
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-[#DCE5F5]">
                ·
              </span>
              <div className="font-sans text-[12.5px] font-medium text-[#687794] whitespace-nowrap shrink-0">
                Built by <span className="font-display font-semibold text-[#101B3C]">Code Crusaders</span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Send / Publish Modal */}
      {showPublishModal && brief && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3C]/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 shadow-[0_24px_60px_rgba(16,27,60,0.24)] space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-[#DCE5F5]">
              <div>
                <h2
                  id="publish-modal-title"
                  className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#101B3C]"
                >
                  Send or Publish Brief
                </h2>
                <p className="font-sans text-[12.5px] leading-[1.55] text-[#687794] mt-1">
                  Share a published client brief link, send clarification questions by email, or download the brief file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#687794] hover:text-[#101B3C] hover:bg-[#EAF0FF] rounded-lg transition-colors duration-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Publish Shareable Link */}
            <div className="rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-[13.5px] font-semibold tracking-[-0.01em] text-[#101B3C]">
                  <Globe className="w-4 h-4 text-[#345BFF]" />
                  <span>Publish Client-Ready Link</span>
                </div>
                <button
                  type="button"
                  onClick={handlePublishBrief}
                  disabled={isPublishing}
                  className="px-3.5 py-1.5 font-sans text-[12px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-50"
                >
                  {isPublishing ? 'Publishing...' : publishedUrl ? 'Republish' : 'Publish Link'}
                </button>
              </div>

              {publishError && (
                <p className="font-sans text-[12px] font-medium text-[#DC2626]">{publishError}</p>
              )}

              {publishedUrl && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    value={publishedUrl}
                    aria-label="Published brief URL"
                    className="flex-1 min-w-0 font-mono text-[11.5px] bg-[#FFFFFF] border border-[#DCE5F5] rounded-lg px-2.5 py-1.5 text-[#172442] focus:outline-none focus:border-[#345BFF]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyPublishedUrl}
                    className="px-2.5 py-1.5 font-sans text-[12px] font-medium text-[#345BFF] bg-[#EAF0FF] border border-[#DCE5F5] hover:bg-[#DCE5F5] rounded-lg transition-colors duration-200 cursor-pointer shrink-0"
                  >
                    {copiedPublishedUrl ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={publishedUrl}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-sans text-[12px] font-medium text-[#172442] bg-[#FFFFFF] border border-[#DCE5F5] rounded-lg hover:border-[#345BFF] transition-colors duration-200 shrink-0"
                  >
                    Open <ExternalLink className="w-3 h-3 text-[#345BFF]" />
                  </a>
                </div>
              )}
            </div>

            {/* 2. Send Questions via Email */}
            <div className="rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] p-4 space-y-3">
              <div className="flex items-center gap-2 font-display text-[13.5px] font-semibold tracking-[-0.01em] text-[#101B3C]">
                <Mail className="w-4 h-4 text-[#345BFF]" />
                <span>Send Clarification Questions by Email</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="client@company.com (optional)"
                  className="flex-1 font-sans text-[12.5px] bg-[#FFFFFF] border border-[#DCE5F5] rounded-lg px-3 py-2 text-[#172442] placeholder:text-[#687794]/85 focus:outline-none focus:border-[#345BFF] transition-colors duration-200"
                />
                <a
                  href={mailtoHref}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-lg transition-colors duration-200 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Open Email App
                </a>
              </div>
            </div>

            {/* 3. Download Brief File */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadBriefFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-sans text-[12px] font-medium text-[#345BFF] bg-[#EAF0FF] border border-[#DCE5F5] hover:bg-[#DCE5F5] rounded-full transition-colors duration-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#345BFF]" />
                Download Brief (.txt)
              </button>

              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 font-sans text-[12.5px] font-medium text-[#687794] hover:text-[#101B3C] transition-colors duration-200 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <AiBriefChatbot
        isOpen={showAiChat}
        onOpen={() => setShowAiChat(true)}
        onClose={() => setShowAiChat(false)}
        workspaceRequest={rawRequest}
        workspaceQuestions={brief?.clarificationQuestions ?? []}
      />
    </div>
  );
}
