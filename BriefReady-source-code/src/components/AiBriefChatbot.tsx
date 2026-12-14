import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { ClarificationQuestion } from '../types/brief.ts';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isReport?: boolean;
}

const BRIEFORA_LOGO_URL = '/src/assets/images/briefora_ai_logo_1797221501945.jpg';

function BrieforaLogo({ className = 'w-7 h-7' }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`${className} rounded-full bg-[#EAF0FF] text-[#345BFF] inline-flex items-center justify-center shrink-0`}
      >
        <Bot className="w-4 h-4" />
      </span>
    );
  }

  return (
    <span
      className={`${className} rounded-full bg-[#FFFFFF] inline-flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={BRIEFORA_LOGO_URL}
        alt="Briefora AI logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain scale-[1.28] select-none pointer-events-none"
      />
    </span>
  );
}

interface AiBriefChatbotProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  workspaceRequest: string;
  workspaceQuestions: ClarificationQuestion[];
}

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#101B3C]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function SafeStructuredReply({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');

  return (
    <div className="space-y-1.5 font-sans text-[13.5px] leading-[1.65] text-[#172442]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }

        if (/^#{1,3}\s+/.test(line)) {
          const heading = line.replace(/^#{1,3}\s+/, '');
          return (
            <h4
              key={idx}
              className="pt-2.5 first:pt-0 font-display text-[13.5px] font-semibold tracking-[-0.014em] text-[#101B3C] border-b border-[#DCE5F5] pb-1"
            >
              {heading}
            </h4>
          );
        }

        if (/^-\s*\[\s*[xX ]?\s*\]\s+/.test(line)) {
          const isChecked = /^-\s*\[\s*[xX]\s*\]/.test(line);
          const content = line.replace(/^-\s*\[\s*[xX ]?\s*\]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span
                className={`mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                  isChecked
                    ? 'border-[#345BFF] bg-[#345BFF] text-white'
                    : 'border-[#DCE5F5] bg-[#FAF8F4]'
                }`}
              >
                {isChecked ? '✓' : ''}
              </span>
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }

        if (/^[-*•]\s+/.test(line)) {
          const content = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span
                aria-hidden="true"
                className="mt-[9px] h-1.5 w-1.5 rounded-full bg-[#345BFF] shrink-0"
              />
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }

        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-0.5">
                <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#345BFF] pt-0.5 shrink-0">
                  {match[1]}
                </span>
                <span>{renderInlineBold(match[2])}</span>
              </div>
            );
          }
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function AiBriefChatbot({
  isOpen,
  onOpen,
  onClose,
  workspaceRequest,
  workspaceQuestions,
}: AiBriefChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [chatMode, setChatMode] = useState<'analyze' | 'chat'>('analyze');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAnalyzedRequest, setLastAnalyzedRequest] = useState('');
  const [lastAnalysisReport, setLastAnalysisReport] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const answeredWorkspaceItems = workspaceQuestions.filter(
    (q) => q.answered && q.answerNote.trim()
  );

  const sendChatRequest = async (payload: {
    userDisplay: string;
    mode: 'analyze' | 'clarify' | 'chat';
    message: string;
    originalRequest?: string;
    previousAnalysis?: string;
    answers?: Array<{ question: string; answer: string }>;
  }) => {
    if (isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: payload.userDisplay,
    };
    const aiMsgId = `ai-${Date.now() + 1}`;

    const historySnapshot = messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: payload.mode,
          message: payload.message,
          originalRequest: payload.originalRequest,
          previousAnalysis: payload.previousAnalysis,
          answers: payload.answers,
          history: payload.mode === 'chat' ? historySnapshot : undefined,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !res.body || !contentType.includes('text/event-stream')) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errData.error || 'AI assistant could not complete your request.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullReply = '';
      let addedMessage = false;

      const appendChunk = (chunkText: string) => {
        fullReply += chunkText;
        if (!addedMessage) {
          addedMessage = true;
          setMessages((prev) => [
            ...prev,
            {
              id: aiMsgId,
              role: 'assistant',
              text: fullReply,
              isReport: payload.mode === 'analyze' || payload.mode === 'clarify',
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, text: fullReply } : m))
          );
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventBlock of events) {
          const dataLine = eventBlock
            .split('\n')
            .find((line) => line.startsWith('data: '));
          if (!dataLine) continue;

          const parsed = JSON.parse(dataLine.slice(6)) as {
            chunk?: string;
            done?: boolean;
            error?: string;
          };

          if (parsed.error) {
            setError(parsed.error);
            return;
          }

          if (parsed.chunk) {
            appendChunk(parsed.chunk);
          }
        }
      }

      if (fullReply.trim()) {
        if (payload.mode === 'analyze') {
          setLastAnalyzedRequest(payload.message);
          setLastAnalysisReport(fullReply.trim());
          setChatMode('chat');
        } else if (payload.mode === 'clarify') {
          setLastAnalysisReport(fullReply.trim());
        }
      }
    } catch {
      setError('Unable to reach the Briefora AI server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');

    await sendChatRequest({
      userDisplay: trimmed,
      mode: chatMode,
      message: trimmed,
      originalRequest:
        chatMode === 'chat'
          ? lastAnalyzedRequest || workspaceRequest.trim()
          : undefined,
    });
  };

  const handleAnalyzeWorkspace = async () => {
    const trimmed = workspaceRequest.trim();
    if (!trimmed) return;
    await sendChatRequest({
      userDisplay: `Analyze workspace request: "${trimmed.slice(0, 120)}${
        trimmed.length > 120 ? '...' : ''
      }"`,
      mode: 'analyze',
      message: trimmed,
    });
  };

  const handleUpdateWithAnswers = async () => {
    if (!lastAnalysisReport || answeredWorkspaceItems.length === 0) return;
    const formattedAnswers = answeredWorkspaceItems.map((q) => ({
      question: q.question,
      answer: q.answerNote.trim(),
    }));
    await sendChatRequest({
      userDisplay: `Update brief with ${formattedAnswers.length} answered client ${
        formattedAnswers.length === 1 ? 'question' : 'questions'
      }`,
      mode: 'clarify',
      message: 'Update the project report with the client answers.',
      originalRequest: lastAnalyzedRequest || workspaceRequest.trim(),
      previousAnalysis: lastAnalysisReport,
      answers: formattedAnswers,
    });
  };

  const handleCopyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError('Clipboard permission was denied by your browser.');
    }
  };

  const handleReset = () => {
    setMessages([]);
    setError(null);
    setLastAnalysisReport('');
    setLastAnalyzedRequest('');
    setChatMode('analyze');
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Briefora AI Assistant"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full bg-[#101B3C] hover:bg-[#345BFF] text-white border border-[#DCE5F5]/25 ring-4 ring-[#B9F2FF]/65 font-display text-[13.5px] font-semibold tracking-[-0.015em] shadow-[0_12px_30px_rgba(16,27,60,0.28)] hover:shadow-[0_14px_34px_rgba(52,91,255,0.36)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#345BFF]/50"
      >
        <BrieforaLogo className="w-7 h-7 border border-[#DCE5F5]/80" />
        <span>Briefora AI</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Briefora AI Assistant"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end sm:p-4 bg-[#101B3C]/30 backdrop-blur-xs"
    >
      <div className="w-full max-w-[490px] h-full sm:rounded-3xl bg-[#FAF8F4] border border-[#DCE5F5] shadow-[0_24px_64px_rgba(16,27,60,0.22)] flex flex-col overflow-hidden">
        {/* Editorial Header */}
        <div className="px-5 py-4 border-b border-[#DCE5F5] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F3] to-[#EAF0FF]/75 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrieforaLogo className="w-10 h-10 border border-[#DCE5F5] ring-2 ring-[#B9F2FF]/80 shadow-[0_4px_12px_rgba(52,91,255,0.08)]" />
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#101B3C] leading-tight truncate">
                Briefora{' '}
                <em className="font-serif italic font-normal text-[#345BFF] text-[1.12em]">
                  Assistant
                </em>
              </h2>
              <p className="font-sans text-[12px] text-[#687794] truncate mt-0.5">
                Clear client summaries without invented scope
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#DCE5F5] bg-[#FFFFFF] hover:bg-[#EAF0FF] hover:text-[#345BFF] font-sans text-[12px] font-medium text-[#687794] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Briefora AI"
              className="w-8 h-8 rounded-full border border-[#DCE5F5] bg-[#FFFFFF] text-[#687794] hover:text-[#101B3C] hover:bg-[#EAF0FF] inline-flex items-center justify-center transition-colors duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Workspace Quick Actions Strip */}
        {(workspaceRequest.trim().length >= 15 ||
          (lastAnalysisReport && answeredWorkspaceItems.length > 0)) && (
          <div className="px-5 py-2.5 bg-[#F2ECE1]/70 border-b border-[#DCE5F5] flex flex-wrap items-center gap-2">
            {workspaceRequest.trim().length >= 15 && (
              <button
                type="button"
                onClick={() => void handleAnalyzeWorkspace()}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] hover:bg-[#EAF0FF] border border-[#DCE5F5] hover:border-[#345BFF]/50 font-sans text-[12px] font-medium text-[#345BFF] transition-colors duration-200 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Analyze workspace request
              </button>
            )}

            {lastAnalysisReport && answeredWorkspaceItems.length > 0 && (
              <button
                type="button"
                onClick={() => void handleUpdateWithAnswers()}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#345BFF] hover:bg-[#2547DB] font-sans text-[12px] font-semibold text-white transition-colors duration-200 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Update with {answeredWorkspaceItems.length} answers
              </button>
            )}
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-[#FAF8F4]">
          {messages.length === 0 ? (
            <div className="space-y-4 pt-1">
              <div className="rounded-2xl border border-[#DCE5F5] bg-gradient-to-br from-[#FFFFFF] via-[#FFFFFF] to-[#EAF0FF]/65 p-5 shadow-[0_6px_20px_rgba(52,91,255,0.05)]">
                <h3 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#101B3C] leading-snug">
                  Turn vague messages into{' '}
                  <em className="font-serif italic font-normal text-[#345BFF] text-[1.1em]">
                    calm clarity.
                  </em>
                </h3>
                <p className="mt-2 font-sans text-[13.5px] leading-[1.6] text-[#687794]">
                  Paste any client email or chat snippet below. Briefora pulls out
                  confirmed facts and simple follow-up questions in plain English.
                </p>
              </div>

              <div className="space-y-2">
                <p className="px-1 font-mono text-[11px] font-medium text-[#687794]">
                  Quick prompts
                </p>
                <div className="rounded-2xl border border-[#DCE5F5] bg-[#FFFFFF] divide-y divide-[#DCE5F5] overflow-hidden shadow-[0_4px_14px_rgba(52,91,255,0.04)]">
                  {workspaceRequest.trim().length >= 15 && (
                    <button
                      type="button"
                      onClick={() => void handleAnalyzeWorkspace()}
                      className="w-full text-left px-4 py-3 hover:bg-[#EAF0FF]/55 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer group focus-visible:outline-none focus-visible:bg-[#EAF0FF]/70"
                    >
                      <span className="flex items-baseline gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-medium tabular-nums text-[#345BFF] shrink-0">
                          01.
                        </span>
                        <span className="font-sans text-[13px] font-medium text-[#172442] group-hover:text-[#345BFF] transition-colors">
                          Analyze my current workspace request
                        </span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#687794] group-hover:text-[#345BFF] shrink-0 transition-colors" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void sendChatRequest({
                        userDisplay:
                          'Analyze: "We want a clean clothing store website launched quickly with some product categories."',
                        mode: 'analyze',
                        message:
                          'We want a clean clothing store website launched quickly with some product categories.',
                      })
                    }
                    className="w-full text-left px-4 py-3 hover:bg-[#EAF0FF]/55 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer group focus-visible:outline-none focus-visible:bg-[#EAF0FF]/70"
                  >
                    <span className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[#345BFF] shrink-0">
                        {workspaceRequest.trim().length >= 15 ? '02.' : '01.'}
                      </span>
                      <span className="font-sans text-[13px] font-medium text-[#172442] group-hover:text-[#345BFF] transition-colors">
                        Try sample: “Clean clothing store website”
                      </span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#687794] group-hover:text-[#345BFF] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void sendChatRequest({
                        userDisplay:
                          'What are the top 4 questions I should ask before quoting a website?',
                        mode: 'chat',
                        message:
                          'What are the top 4 questions I should ask a client before quoting a website?',
                        originalRequest: workspaceRequest.trim() || undefined,
                      })
                    }
                    className="w-full text-left px-4 py-3 hover:bg-[#EAF0FF]/55 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer group focus-visible:outline-none focus-visible:bg-[#EAF0FF]/70"
                  >
                    <span className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[#345BFF] shrink-0">
                        {workspaceRequest.trim().length >= 15 ? '03.' : '02.'}
                      </span>
                      <span className="font-sans text-[13px] font-medium text-[#172442] group-hover:text-[#345BFF] transition-colors">
                        What should I ask a client before quoting?
                      </span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#687794] group-hover:text-[#345BFF] shrink-0 transition-colors" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="mb-1.5 px-1 flex items-center gap-1.5 font-mono text-[11px] text-[#687794]">
                    <span className="font-medium text-[#101B3C]">Briefora</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.isReport ? 'Client brief summary' : 'Assistant'}</span>
                  </div>
                )}

                <div
                  className={`max-w-[92%] px-4 py-3.5 ${
                    msg.role === 'user'
                      ? 'rounded-2xl rounded-br-md bg-[#345BFF] text-white font-sans text-[13.5px] leading-[1.55] shadow-[0_6px_18px_rgba(52,91,255,0.20)]'
                      : 'rounded-2xl rounded-tl-md bg-[#FFFFFF] border border-[#DCE5F5] text-[#172442] shadow-[0_4px_14px_rgba(52,91,255,0.05)]'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <SafeStructuredReply text={msg.text} />
                  )}
                </div>

                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => void handleCopyReply(msg.id, msg.text)}
                    className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-sans text-[11.5px] font-medium text-[#687794] hover:text-[#345BFF] hover:bg-[#EAF0FF]/60 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-[#007BA7]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy reply
                      </>
                    )}
                  </button>
                )}
              </div>
            ))
          )}

          {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="flex flex-col items-start">
              <div className="mb-1.5 px-1 flex items-center gap-1.5 font-mono text-[11px] text-[#687794]">
                <span className="font-medium text-[#101B3C]">Briefora</span>
                <span aria-hidden="true">·</span>
                <span>Preparing response</span>
              </div>
              <div className="rounded-2xl rounded-tl-md bg-[#FFFFFF] border border-[#DCE5F5] px-4 py-3 font-sans text-[13px] text-[#687794] inline-flex items-center gap-2 shadow-[0_4px_14px_rgba(52,91,255,0.04)]">
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#345BFF] animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#345BFF] animate-bounce" />
                </span>
                <span>Drafting clear summary…</span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 font-sans text-[12.5px] text-[#DC2626]"
            >
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Editorial Input Composer */}
        <div className="px-5 py-4 border-t border-[#DCE5F5] bg-[#FFFFFF] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE1] border border-[#DCE5F5]">
              <button
                type="button"
                onClick={() => setChatMode('analyze')}
                className={`px-3 py-1 rounded-lg font-sans text-[12px] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF] ${
                  chatMode === 'analyze'
                    ? 'bg-[#FFFFFF] text-[#345BFF] font-semibold shadow-xs'
                    : 'text-[#687794] font-medium hover:text-[#101B3C]'
                }`}
              >
                Analyze Request
              </button>
              <button
                type="button"
                onClick={() => setChatMode('chat')}
                className={`px-3 py-1 rounded-lg font-sans text-[12px] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF] ${
                  chatMode === 'chat'
                    ? 'bg-[#FFFFFF] text-[#345BFF] font-semibold shadow-xs'
                    : 'text-[#687794] font-medium hover:text-[#101B3C]'
                }`}
              >
                Ask Follow-up
              </button>
            </div>
            <span className="hidden sm:inline font-mono text-[10.5px] text-[#687794]">
              Enter to send
            </span>
          </div>

          <div className="rounded-2xl border border-[#DCE5F5] bg-[#FAF8F4] focus-within:bg-[#FFFFFF] focus-within:border-[#345BFF] focus-within:ring-3 focus-within:ring-[#B9F2FF]/65 p-2 flex items-end gap-2 transition-all duration-150">
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder={
                chatMode === 'analyze'
                  ? 'Paste a client request for a quick, clear summary…'
                  : 'Ask a quick follow-up question…'
              }
              className="flex-1 min-w-0 bg-transparent px-2 py-1.5 font-sans text-[13.5px] leading-[1.5] text-[#172442] placeholder:text-[#687794]/80 focus:outline-none resize-none"
            />
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="h-9 px-3.5 rounded-xl bg-[#345BFF] hover:bg-[#2547DB] disabled:opacity-40 text-white font-sans text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345BFF]"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
