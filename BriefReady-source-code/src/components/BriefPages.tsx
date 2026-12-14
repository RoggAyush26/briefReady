import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { COMMON_AMBIGUITIES, SAMPLE_REQUESTS } from '../data/sampleRequests.ts';

export type AppPage = 'home' | 'workspace' | 'examples' | 'principles' | 'checks';

export const PAGE_PATHS: Record<AppPage, string> = {
  home: '/',
  workspace: '/workspace',
  examples: '/examples',
  principles: '/principles',
  checks: '/checks',
};

export const PAGE_TITLES: Record<AppPage, string> = {
  home: 'BriefReady — Turn Messy Client Requests Into Clear Project Briefs',
  workspace: 'Workspace — BriefReady',
  examples: 'Examples & Common Ambiguities — BriefReady',
  principles: 'Scope Principles — BriefReady',
  checks: 'What Every Brief Checks — BriefReady',
};

export const PRINCIPLES = [
  {
    index: '/01',
    title: 'Quote, never guess',
    summary:
      "Every confirmed item links directly back to the client's exact words.",
    detail:
      'If a deliverable, integration, or date is not explicitly written in the request, BriefReady refuses to invent it—keeping your estimate grounded in verifiable scope.',
  },
  {
    index: '/02',
    title: 'Surface unclear wording',
    summary:
      'Words like "modern" or "quickly" become clear open questions.',
    detail:
      'Subjective adjectives and vague timeline words are isolated verbatim so you can turn fuzzy expectations into concrete visual benchmarks and calendar dates.',
  },
  {
    index: '/03',
    title: 'Align before building',
    summary:
      'Copy a clean checklist and question list ready for email or Slack.',
    detail:
      'Deliverables remain marked pending until missing decisions are answered, giving freelancers and small teams calm alignment before kicking off design or code.',
  },
];

export const AUDIT_CHECKS = [
  {
    num: '01.',
    title: 'Pages & Structure',
    description:
      'How many pages or screens are needed, and what belongs on each?',
  },
  {
    num: '02.',
    title: 'Core Functionality',
    description:
      'What must visitors actually do—forms, login, payments, or CMS?',
  },
  {
    num: '03.',
    title: 'Content & Assets',
    description:
      'Who supplies the copy, photography, logo, and brand rules—and when?',
  },
  {
    num: '04.',
    title: 'Timeline & Deadlines',
    description:
      'What target date replaces words like "quickly" or "ASAP"?',
  },
  {
    num: '05.',
    title: 'Definition of Done',
    description:
      'How many revision rounds, which devices, and where will it be hosted?',
  },
  {
    num: '06.',
    title: 'Budget & Constraints',
    description:
      'Is there a target budget range so must-have scope can be prioritized?',
  },
];

const HOME_DIRECTORY = [
  {
    num: '01.',
    page: 'workspace' as AppPage,
    title: 'Brief Workspace',
    description:
      'Paste any client email or chat message to extract confirmed facts, highlight unclear terms, and edit deliverables.',
    cta: 'Open workspace',
  },
  {
    num: '02.',
    page: 'examples' as AppPage,
    title: 'Examples & Ambiguities',
    description:
      'Inspect real messy phrases and sample briefs to see how vague wording turns into concrete questions.',
    cta: 'Browse examples',
  },
  {
    num: '03.',
    page: 'principles' as AppPage,
    title: 'Scope Principles',
    description:
      'Review the three rules BriefReady enforces so no estimate relies on guesswork or unconfirmed assumptions.',
    cta: 'Read principles',
  },
  {
    num: '04.',
    page: 'checks' as AppPage,
    title: 'What Every Brief Checks',
    description:
      'Explore the six essential scope areas audited automatically across pages, features, assets, timeline, and budget.',
    cta: 'View checklist',
  },
];

interface HomeDirectorySectionProps {
  onNavigate: (page: AppPage) => void;
}

export function HomeDirectorySection({ onNavigate }: HomeDirectorySectionProps) {
  return (
    <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,91,255,0.05)]">
      <div className="max-w-2xl mb-6">
        <h2 className="type-section-heading text-[#101B3C] text-balance">
          Explore BriefReady
        </h2>
        <p className="mt-2.5 type-body text-[#687794] max-w-[58ch]">
          Move directly to the interactive brief editor, test common ambiguous requests, or review the rules behind every scope audit.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {HOME_DIRECTORY.map((item) => (
          <a
            key={item.page}
            href={PAGE_PATHS[item.page]}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(item.page);
            }}
            className="text-left rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/50 hover:bg-[#EAF0FF]/85 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(52,91,255,0.08)] p-5 transition-all duration-200 flex flex-col justify-between gap-4"
          >
            <div>
              <span className="font-mono text-[12px] font-medium text-[#345BFF]">
                {item.num}
              </span>
              <h3 className="mt-2.5 type-card-title text-[#101B3C]">
                {item.title}
              </h3>
              <p className="mt-2 font-sans text-[12.5px] text-[#687794] leading-[1.6]">
                {item.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[#345BFF]">
              {item.cta} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

interface ExamplesPageProps {
  onSelectSample: (text: string, clientName: string) => void;
  onNavigate: (page: AppPage) => void;
}

export function ExamplesPage({ onSelectSample, onNavigate }: ExamplesPageProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,91,255,0.05)]">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#DCE5F5]">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium text-[#345BFF] mb-2">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('home');
                }}
                className="hover:underline"
              >
                Home
              </a>{' '}
              / Examples
            </p>
            <h1 className="type-section-heading text-[#101B3C] text-balance">
              Common Ambiguities
            </h1>
            <p className="mt-2.5 type-body text-[#687794] max-w-[58ch]">
              Real requests often hide scope inside friendly shorthand. Click any
              phrase below to open it in the Workspace and see what still needs the
              client’s answer.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="inline-flex items-center gap-1.5 px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
          >
            Open Workspace <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {COMMON_AMBIGUITIES.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => onSelectSample(example.quote, '')}
              className="text-left rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/50 hover:bg-[#EAF0FF]/85 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(52,91,255,0.08)] p-4 sm:p-4.5 transition-all duration-200 flex flex-col justify-between gap-3.5 cursor-pointer"
            >
              <div>
                <p className="font-display text-[15px] font-medium tracking-[-0.01em] text-[#101B3C] leading-[1.38]">
                  “{example.quote}”
                </p>
                <p className="mt-2 font-sans text-[12.5px] text-[#687794] leading-[1.6]">
                  {example.note}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 font-sans text-[12px] font-semibold text-[#345BFF]">
                Test in Workspace <ArrowRight className="w-3 h-3" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,91,255,0.05)]">
        <div className="max-w-2xl mb-6">
          <h2 className="type-doc-title text-[#101B3C]">
            Full Sample Client Requests
          </h2>
          <p className="mt-2 type-body text-[#687794] max-w-[58ch]">
            Load a full multi-sentence client message directly into the brief workbench.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_REQUESTS.map((sample, idx) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample.text, sample.clientName)}
              className="text-left rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] hover:border-[#345BFF]/50 hover:bg-[#EAF0FF]/85 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(52,91,255,0.08)] p-5 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-[11.5px] font-medium text-[#345BFF] mb-2.5">
                  <span>{String(idx + 1).padStart(2, '0')}.</span>
                  <span className="text-[#687794]">{sample.clientName}</span>
                </div>
                <h3 className="type-card-title text-[#101B3C]">{sample.label}</h3>
                <p className="mt-2 font-sans text-[13px] text-[#687794] leading-[1.6]">
                  “{sample.text}”
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[#345BFF]">
                Analyze in Workspace <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

interface PrinciplesPageProps {
  activePrinciple: string | null;
  onTogglePrinciple: (index: string) => void;
  onNavigate: (page: AppPage) => void;
  renderLogo: (className?: string, framed?: boolean) => ReactNode;
}

export function PrinciplesPage({
  activePrinciple,
  onTogglePrinciple,
  onNavigate,
  renderLogo,
}: PrinciplesPageProps) {
  return (
    <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,91,255,0.05)]">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#DCE5F5]">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium text-[#345BFF] mb-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:underline"
            >
              Home
            </a>{' '}
            / Principles
          </p>
          <h1 className="type-section-heading text-[#101B3C] text-balance">
            How BriefReady protects{' '}
            <em className="font-serif italic font-normal text-[#345BFF] text-[1.12em]">
              your scope
            </em>
          </h1>
          <p className="mt-2.5 type-body text-[#687794] max-w-[58ch]">
            Designed for freelancers and small teams who want calm alignment
            before kicking off design or code. Tap any card to inspect the rule.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          className="inline-flex items-center gap-1.5 px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
        >
          Try in Workspace <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {PRINCIPLES.map((item) => {
          const isExpanded = activePrinciple === item.index;
          return (
            <button
              key={item.index}
              type="button"
              onClick={() => onTogglePrinciple(item.index)}
              className={`text-left rounded-2xl border p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer ${
                isExpanded
                  ? 'border-[#345BFF] bg-[#EAF0FF] shadow-[0_6px_18px_rgba(52,91,255,0.09)]'
                  : 'border-[#DCE5F5] bg-[#F7F4ED] hover:bg-[#EAF0FF]/75 hover:border-[#345BFF]/50 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(52,91,255,0.08)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between font-mono text-[11.5px] font-medium text-[#345BFF] mb-5">
                  <span>{item.index}</span>
                  {renderLogo('w-6 h-6', true)}
                </div>
                <h2 className="type-card-title text-[#101B3C]">{item.title}</h2>
                <p className="mt-2 font-sans text-[13px] text-[#687794] leading-[1.62]">
                  {item.summary}
                </p>
                {isExpanded && (
                  <p className="mt-3.5 pt-3.5 border-t border-[#DCE5F5] font-sans text-[13px] text-[#172442] leading-[1.65]">
                    {item.detail}
                  </p>
                )}
              </div>
              <span className="font-sans text-[12px] font-semibold text-[#345BFF] inline-flex items-center gap-1.5">
                {isExpanded ? 'Hide rule' : 'Inspect rule'}{' '}
                <ArrowRight className="w-3.5 h-3.5 text-[#345BFF]" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 pt-5 border-t border-[#DCE5F5] flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[13px] text-[#687794]">
          Want to see the six scope areas audited against these principles?
        </p>
        <button
          type="button"
          onClick={() => onNavigate('checks')}
          className="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#345BFF] hover:text-[#2547DB] transition-colors duration-200 cursor-pointer"
        >
          View scope checklist <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}

interface ChecksPageProps {
  onNavigate: (page: AppPage) => void;
}

export function ChecksPage({ onNavigate }: ChecksPageProps) {
  return (
    <section className="rounded-3xl bg-[#FFFFFF] border border-[#DCE5F5] p-6 sm:p-8 shadow-[0_8px_28px_rgba(52,91,255,0.05)]">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#DCE5F5]">
        <div>
          <p className="font-mono text-[11px] font-medium text-[#345BFF] mb-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:underline"
            >
              Home
            </a>{' '}
            / What it Checks
          </p>
          <h1 className="type-section-heading text-[#101B3C]">
            What every complete brief checks
          </h1>
          <p className="mt-2 type-body text-[#687794] max-w-[58ch]">
            Six essential scope areas BriefReady audits in every pasted request.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          className="inline-flex items-center gap-1.5 px-4 py-2 font-sans text-[12.5px] font-semibold text-white bg-[#345BFF] hover:bg-[#2547DB] rounded-full transition-colors duration-200 whitespace-nowrap cursor-pointer"
        >
          Audit a Request <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {AUDIT_CHECKS.map((check) => (
          <div
            key={check.num}
            className="rounded-2xl border border-[#DCE5F5] bg-[#F7F4ED] hover:bg-[#EAF0FF]/75 hover:border-[#345BFF]/45 transition-all duration-200 p-4 sm:p-5"
          >
            <h2 className="font-display text-[15px] font-semibold tracking-[-0.012em] text-[#101B3C]">
              <span className="font-mono text-[12px] font-medium text-[#345BFF] mr-2">
                {check.num}
              </span>
              {check.title}
            </h2>
            <p className="mt-2 font-sans text-[12.5px] text-[#687794] leading-[1.6]">
              {check.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-5 border-t border-[#DCE5F5] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('examples')}
          className="inline-flex items-center gap-1.5 font-sans text-[12.5px] font-semibold text-[#345BFF] hover:text-[#2547DB] transition-colors duration-200 cursor-pointer"
        >
          Browse sample client requests <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          className="font-sans text-[12.5px] font-medium text-[#687794] hover:text-[#101B3C] transition-colors duration-200 cursor-pointer"
        >
          Go to Workspace
        </button>
      </div>
    </section>
  );
}
