import { useEffect } from 'react';
import type { Task } from '../types/task';

interface DeleteConfirmModalProps {
  task: Task | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  task,
  isDeleting = false,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!task) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [task, isDeleting, onCancel]);

  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 animate-backdrop-in"
        onClick={isDeleting ? undefined : onCancel}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md rounded-2xl border border-[#252B38] bg-[#151923] p-6 shadow-2xl animate-modal-in">
        <h2
          id="delete-modal-title"
          className="font-display text-[17px] font-semibold text-[#F8FAFC]"
        >
          Delete task?
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#94A3B8]">
          Are you sure you want to delete{' '}
          <span className="font-medium text-[#F8FAFC]">&ldquo;{task.title}&rdquo;</span>?
          This action cannot be undone.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-[#252B38] bg-[#1C2230] px-4 py-2 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#252B38] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-lg bg-[#EF4444] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#DC2626] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]/50 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete Task'}
          </button>
        </div>
      </div>
    </div>
  );
}
