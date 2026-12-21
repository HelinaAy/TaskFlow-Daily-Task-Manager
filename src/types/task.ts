export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate: string;
  createdAt: string;
}

export type TaskFilter = 'all' | 'pending' | 'completed';

export type NavSection = 'overview' | 'tasks' | 'completed' | 'settings';

export const TASK_CONSTRAINTS = {
  TITLE_MIN: 1,
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 600,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  DUE_DATE_PATTERN: /^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$/,
} as const;

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Finalize Q1 project roadmap',
    description:
      'Review milestone dates with the product team and align key deliverables before Friday sync.',
    completed: false,
    priority: 'high',
    dueDate: '2026-12-23',
    createdAt: '2026-12-21T08:00:00.000Z',
  },
  {
    id: 'task-2',
    title: 'Prepare weekly team standup notes',
    description:
      'Summarize completed work, current priorities, and any blockers needing follow-up.',
    completed: true,
    priority: 'medium',
    dueDate: '2026-12-21',
    createdAt: '2026-12-21T07:30:00.000Z',
  },
  {
    id: 'task-3',
    title: 'Review landing page copy updates',
    description:
      'Proofread headline clarity and verify that all call-to-action sections read naturally.',
    completed: false,
    priority: 'medium',
    dueDate: '2026-12-24',
    createdAt: '2026-12-20T16:45:00.000Z',
  },
  {
    id: 'task-4',
    title: 'Send client proposal for design refresh',
    description:
      'Attach revised scope breakdown, timeline estimate, and next steps for kickoff.',
    completed: false,
    priority: 'high',
    dueDate: '2026-12-22',
    createdAt: '2026-12-20T14:20:00.000Z',
  },
  {
    id: 'task-5',
    title: 'Organize shared workspace folders',
    description:
      'Archive completed documents from last month and standardize naming across active projects.',
    completed: true,
    priority: 'low',
    dueDate: '2026-12-20',
    createdAt: '2026-12-19T11:10:00.000Z',
  },
  {
    id: 'task-6',
    title: 'Schedule customer feedback interviews',
    description:
      'Reach out to three recent users to gather insights on the onboarding workflow.',
    completed: false,
    priority: 'low',
    dueDate: '2026-12-27',
    createdAt: '2026-12-19T09:05:00.000Z',
  },
];
