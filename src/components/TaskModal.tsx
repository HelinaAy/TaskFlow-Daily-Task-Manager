import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  TASK_CONSTRAINTS,
  type Task,
  type TaskPriority,
} from '../types/task';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (data: {
    title: string;
    description: string;
    priority: TaskPriority;
    dueDate: string;
  }) => Promise<void> | void;
}

const PRIORITY_OPTIONS: { value: TaskPriority; label: string; dotColor: string }[] = [
  { value: 'low', label: 'Low', dotColor: 'bg-[#94A3B8]' },
  { value: 'medium', label: 'Medium', dotColor: 'bg-[#F59E0B]' },
  { value: 'high', label: 'High', dotColor: 'bg-[#EF4444]' },
];

export function TaskModal({
  isOpen,
  editingTask,
  isSaving = false,
  onClose,
  onSave,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(editingTask ? editingTask.title : '');
      setDescription(editingTask ? editingTask.description : '');
      setPriority(editingTask ? editingTask.priority : 'medium');
      setDueDate(editingTask ? editingTask.dueDate : '');
      setError('');
      const frame = requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isOpen, editingTask]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim().slice(0, TASK_CONSTRAINTS.TITLE_MAX);
    const trimmedDesc = description.trim().slice(0, TASK_CONSTRAINTS.DESCRIPTION_MAX);
    const cleanDue = TASK_CONSTRAINTS.DUE_DATE_PATTERN.test(dueDate) ? dueDate : '';

    if (trimmedTitle.length < TASK_CONSTRAINTS.TITLE_MIN) {
      setError('Task title is required.');
      titleInputRef.current?.focus();
      return;
    }

    await onSave({
      title: trimmedTitle,
      description: trimmedDesc,
      priority,
      dueDate: cleanDue,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 animate-backdrop-in"
        onClick={isSaving ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg rounded-2xl border border-[#252B38] bg-[#151923] p-6 shadow-2xl animate-modal-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="task-modal-title"
              className="font-display text-[17px] font-semibold text-[#F8FAFC]"
            >
              {editingTask ? 'Edit Task' : 'Create Task'}
            </h2>
            <p className="mt-1 text-[13px] text-[#94A3B8]">
              {editingTask
                ? 'Update task details, priority, or due date.'
                : 'Add a new item to keep your day on track.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1C2230] hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="task-title"
              className="block text-[13px] font-medium text-[#F8FAFC]"
            >
              Task title <span className="text-[#EF4444]">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="task-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Finalize release checklist"
              maxLength={TASK_CONSTRAINTS.TITLE_MAX}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'task-title-error' : undefined}
              className={`mt-1.5 block w-full rounded-lg border bg-[#10131B] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30 ${
                error
                  ? 'border-[#EF4444] focus-visible:border-[#EF4444]'
                  : 'border-[#252B38] focus-visible:border-[#8B5CF6]'
              }`}
            />
            {error && (
              <p
                id="task-title-error"
                className="mt-1.5 text-xs font-medium text-[#EF4444]"
              >
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="block text-[13px] font-medium text-[#F8FAFC]"
            >
              Description{' '}
              <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add helpful context or next steps..."
              maxLength={TASK_CONSTRAINTS.DESCRIPTION_MAX}
              className="mt-1.5 block w-full resize-none rounded-lg border border-[#252B38] bg-[#10131B] px-3.5 py-2.5 text-sm leading-relaxed text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-[13px] font-medium text-[#F8FAFC]">
                Priority
              </span>
              <div
                role="radiogroup"
                aria-label="Task priority"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-[#252B38] bg-[#10131B] p-1"
              >
                {PRIORITY_OPTIONS.map((option) => {
                  const isSelected = priority === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setPriority(option.value)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#1C2230] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${option.dotColor}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="task-due-date"
                className="block text-[13px] font-medium text-[#F8FAFC]"
              >
                Due date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-[#252B38] bg-[#10131B] px-3 py-2 text-[13px] text-[#F8FAFC] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30 tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#252B38]/80">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-[#252B38] bg-[#1C2230] px-4 py-2 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#252B38] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#8B5CF6] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSaving
                ? 'Saving...'
                : editingTask
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
