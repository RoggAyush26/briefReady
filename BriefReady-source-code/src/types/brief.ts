export type BriefSectionFilter =
  | 'all'
  | 'confirmed-unclear'
  | 'missing'
  | 'deliverables'
  | 'questions'
  | 'history';

export type DetailCategory =
  | 'Deliverable'
  | 'Timeline'
  | 'Budget'
  | 'Platform'
  | 'Audience'
  | 'Feature'
  | 'Constraint'
  | 'Asset';

export interface ConfirmedDetail {
  id: string;
  category: DetailCategory;
  statement: string;
  sourceQuote: string;
}

export interface UnclearWording {
  id: string;
  phrase: string;
  context: string;
  reason: string;
  suggestedClarification: string;
  resolutionNote: string;
  resolved: boolean;
}

export type DecisionPriority = 'High' | 'Medium';

export interface MissingDecision {
  id: string;
  topic: string;
  headline: string;
  priority: DecisionPriority;
  prompt: string;
  impact: string;
  options?: string[];
  multiSelect?: boolean;
  selectedOptions?: string[];
  decisionNote: string;
  resolved: boolean;
}

export interface DeliverableItem {
  id: string;
  title: string;
  category: string;
  description: string;
  status: 'Confirmed' | 'Pending client answer';
  completed: boolean;
}

export interface ClarificationQuestion {
  id: string;
  topic: string;
  question: string;
  options?: string[];
  multiSelect?: boolean;
  selectedOption?: string;
  selectedOptions?: string[];
  linkedSource: string;
  included: boolean;
  answered: boolean;
  answerNote: string;
}

export interface BriefStats {
  wordCount: number;
  sentenceCount: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  deliverableCount: number;
  questionCount: number;
}

export interface ProjectBrief {
  id: string;
  title: string;
  projectType: string;
  clientContext: string;
  rawRequest: string;
  analyzedAt: string;
  confirmedDetails: ConfirmedDetail[];
  unclearWording: UnclearWording[];
  missingDecisions: MissingDecision[];
  deliverables: DeliverableItem[];
  clarificationQuestions: ClarificationQuestion[];
  stats: BriefStats;
}

export interface BriefRevision {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  rawRequest: string;
  clientName: string;
  brief: ProjectBrief;
}

export interface AnalyzeRequestPayload {
  request: string;
  clientName?: string;
}

export interface ApiHealthResponse {
  ok: boolean;
  status: string;
  service: string;
  timestamp: string;
}

export interface ApiBriefStatusResponse {
  service: string;
  status: string;
  analyzerMode: 'rule-based';
  endpoints: Array<{
    method: string;
    path: string;
    description: string;
  }>;
}
