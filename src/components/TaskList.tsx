import {
  Calendar,
  Check,
  ClipboardList,
  Flag,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Task, TaskFilter, TaskPriority } from '../types/task';

interface TaskListProps {
  tasks: Task[];
  filter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  totalCount: number;
  pendingCount: number;
  completedCount: number;
  isLoading: boolean;
  onToggleComplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCreateNew: () => void;
}

const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; colorClass: string }
> = {
  low: { label: 'Low', colorClass: 'text-[#94A3B8]' },
  medium: { label: 'Medium', colorClass: 'text-[#F59E0B]' },
  high: { label: 'High', colorClass: 'text-[#EF4444]' },
};

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatDueDate(dateStr: string): { label: string; tone: 'muted' | 'warning' | 'danger' } | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const formatted = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (diffDays < 0) return { label: `Due ${formatted}`, tone: 'danger' };
  if (diffDays === 0) return { label: 'Due today', tone: 'warning' };
  return { label: `Due ${formatted}`, tone: 'muted' };
}

export function TaskList({
  tasks,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  totalCount,
  pendingCount,
  completedCount,
  isLoading,
  onToggleComplete,
  onEdit,
  onDelete,
  onCreateNew,
}: TaskListProps) {
  const tabs: { id: TaskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: totalCount },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'completed', label: 'Completed', count: completedCount },
  ];

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <section aria-label="My Tasks" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-[#F8FAFC]">
          My Tasks
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="block w-full rounded-lg border border-[#252B38] bg-[#10131B] py-2 pl-9 pr-8 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/25"
            />
            {hasSearch && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-[#64748B] hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter tasks by status"
            className="inline-flex items-center self-start rounded-lg border border-[#252B38] bg-[#10131B] p-1"
          >
            {tabs.map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1C2230] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11.5px] ${
                      isActive ? 'text-[#A78BFA]' : 'text-[#64748B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#252B38] bg-[#151923] overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-[#252B38]/80" aria-busy="true" aria-label="Loading tasks">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-start gap-4 px-5 py-4.5">
                <div className="mt-0.5 h-5 w-5 rounded-[6px] bg-[#1C2230] animate-pulse shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-48 rounded bg-[#1C2230] animate-pulse" />
                  <div className="h-3.5 w-3/4 rounded bg-[#1C2230]/70 animate-pulse" />
                  <div className="h-3 w-36 rounded bg-[#1C2230]/50 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#252B38] bg-[#1C2230] text-[#A78BFA]"
              aria-hidden="true"
            >
              <ClipboardList className="h-5 w-5" />
            </div>

            {hasSearch ? (
              <>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-[#F8FAFC]">
                  No matching tasks
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-[#94A3B8]">
                  No tasks match &ldquo;{searchQuery.trim()}&rdquo;. Try another keyword or clear your search.
                </p>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#252B38] bg-[#1C2230] px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:bg-[#252B38] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Clear search
                </button>
              </>
            ) : totalCount === 0 ? (
              <>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-[#F8FAFC]">
                  No tasks yet. Start by adding your first task.
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-[#94A3B8]">
                  Keep track of priorities, due dates, and daily progress in one place.
                </p>
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Task</span>
                </button>
              </>
            ) : (
              <>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-[#F8FAFC]">
                  {filter === 'pending'
                    ? 'All tasks completed'
                    : 'No completed tasks yet'}
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-[#94A3B8]">
                  {filter === 'pending'
                    ? 'You have no pending items remaining.'
                    : 'Check off a task to see it appear here.'}
                </p>
                {filter === 'pending' && (
                  <button
                    type="button"
                    onClick={onCreateNew}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Task</span>
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#252B38]/80">
            {tasks.map((task) => {
              const priorityMeta = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium;
              const createdLabel = formatShortDate(task.createdAt);
              const dueMeta = formatDueDate(task.dueDate);

              return (
                <li
                  key={task.id}
                  className="group flex items-start gap-3.5 sm:gap-4 px-5 py-4 transition-colors duration-150 hover:bg-[#1C2230]/55"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`}
                    onClick={() => onToggleComplete(task.id)}
                    className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#151923] cursor-pointer ${
                      task.completed
                        ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white hover:bg-[#7C3AED] hover:border-[#7C3AED]'
                        : 'border-[#3B4457] bg-[#10131B] hover:border-[#A78BFA]'
                    }`}
                  >
                    {task.completed && <Check className="h-3 w-3 stroke-[2.75]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`font-display text-[14.5px] font-medium leading-snug transition-colors duration-150 ${
                            task.completed
                              ? 'text-[#64748B] line-through decoration-[#475569]'
                              : 'text-[#F8FAFC]'
                          }`}
                        >
                          {task.title}
                        </h3>
                        {task.description && (
                          <p
                            className={`mt-1 text-[13.5px] leading-relaxed max-w-2xl ${
                              task.completed ? 'text-[#475569]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {task.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              task.completed ? 'text-[#64748B]' : priorityMeta.colorClass
                            }`}
                          >
                            <Flag className="h-3 w-3" aria-hidden="true" />
                            <span>{priorityMeta.label}</span>
                          </span>

                          {dueMeta && (
                            <>
                              <span aria-hidden="true" className="text-[#334155]">
                                ·
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  task.completed
                                    ? 'text-[#64748B]'
                                    : dueMeta.tone === 'danger'
                                      ? 'text-[#EF4444]'
                                      : dueMeta.tone === 'warning'
                                        ? 'text-[#F59E0B]'
                                        : 'text-[#94A3B8]'
                                }`}
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                <span>{dueMeta.label}</span>
                              </span>
                            </>
                          )}

                          {createdLabel && (
                            <>
                              <span aria-hidden="true" className="text-[#334155]">
                                ·
                              </span>
                              <span className="tabular-nums text-[#64748B]">
                                Created {createdLabel}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 -mr-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#1C2230] hover:text-[#A78BFA] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(task)}
                          aria-label={`Delete "${task.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EF4444]/12 hover:text-[#EF4444] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
