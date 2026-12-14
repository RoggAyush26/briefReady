export interface SampleRequest {
  id: string;
  label: string;
  clientName: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'modern-website',
    label: 'Modern website',
    clientName: '',
    text: 'Build a modern website quickly',
  },
  {
    id: 'startup-launch',
    label: 'Startup launch',
    clientName: 'Northstar',
    text: 'We need a clean, high-converting landing page for our Northstar startup launch next month with a waitlist signup form, pricing section, and basic analytics. Keep it lightweight and fast so our team can edit copy later.',
  },
  {
    id: 'app-redesign',
    label: 'App redesign',
    clientName: 'Harborview',
    text: 'We want to redesign our customer booking web app to feel sleek and user-friendly on mobile. Users should log in, pick an appointment slot, and pay via Stripe. Needs to sync with Google Calendar and feel seamless.',
  },
];

export const COMMON_AMBIGUITIES: Array<{ id: string; quote: string; note: string }> = [
  {
    id: 'amb-1',
    quote: 'Build a modern website quickly',
    note: 'A 4-word ask with zero page count, style direction, or launch date.',
  },
  {
    id: 'amb-2',
    quote: 'Make the homepage pop',
    note: 'Subjective visual feedback without brand references or layout goals.',
  },
  {
    id: 'amb-3',
    quote: 'Just a simple booking app',
    note: '"Simple" hides login roles, calendar sync, reminders, and rescheduling.',
  },
  {
    id: 'amb-4',
    quote: "We'll send text and photos later",
    note: 'Unowned content delays design layout and launch readiness.',
  },
  {
    id: 'amb-5',
    quote: 'Standard store with Stripe',
    note: 'Leaves product count, shipping rules, tax, and inventory sync unstated.',
  },
];
