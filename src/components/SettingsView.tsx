import { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, Mail, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { TASK_CONSTRAINTS } from '../types/task';

interface SettingsViewProps {
  isSignedIn: boolean;
  displayName: string;
  email: string;
  emailVerified: boolean;
  completedCount: number;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onClearCompleted: () => Promise<void> | void;
  onOpenAuth: (mode: 'signup' | 'signin') => void;
  onSignOut: () => void;
}

export function SettingsView({
  isSignedIn,
  displayName,
  email,
  emailVerified,
  completedCount,
  onUpdateDisplayName,
  onResendVerification,
  onRefreshVerification,
  onClearCompleted,
  onOpenAuth,
  onSignOut,
}: SettingsViewProps) {
  const [nameInput, setNameInput] = useState(displayName);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  const handleSaveName = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setIsSaving(true);
    try {
      await onUpdateDisplayName(trimmed);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <section className="rounded-xl border border-[#252B38] bg-[#151923] p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-[#F8FAFC]">
              Account
            </h2>
            <p className="mt-1 text-[13px] text-[#94A3B8]">
              {isSignedIn
                ? 'Manage your profile details and account sync status.'
                : 'Sign up with Google or email to personalize your dashboard and save tasks.'}
            </p>
          </div>
          {!isSignedIn && (
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#7C3AED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Sign Up</span>
            </button>
          )}
        </div>

        {isSignedIn ? (
          <div className="mt-6 space-y-5">
            <form onSubmit={handleSaveName} className="space-y-3">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="block text-[13px] font-medium text-[#F8FAFC]"
                >
                  Display name
                </label>
                <div className="mt-1.5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="settings-display-name"
                    type="text"
                    value={nameInput}
                    onChange={(event) => setNameInput(event.target.value)}
                    maxLength={TASK_CONSTRAINTS.DISPLAY_NAME_MAX}
                    className="flex-1 rounded-lg border border-[#252B38] bg-[#10131B] px-3.5 py-2 text-sm text-[#F8FAFC] focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30"
                  />
                  <button
                    type="submit"
                    disabled={isSaving || nameInput.trim() === displayName || !nameInput.trim()}
                    className="rounded-lg bg-[#8B5CF6] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#7C3AED] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? 'Saving...' : 'Save Name'}
                  </button>
                </div>
              </div>
            </form>

            <div className="pt-4 border-t border-[#252B38]/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="inline-flex items-center gap-2 text-[#94A3B8]">
                  <Mail className="h-4 w-4 text-[#64748B]" />
                  <span>{email}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    emailVerified ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                  }`}
                >
                  {emailVerified ? (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verified · Cloud sync active</span>
                    </>
                  ) : (
                    <span>Unverified · Local session only</span>
                  )}
                </span>
              </div>

              {!emailVerified && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onResendVerification}
                    className="rounded-lg border border-[#252B38] bg-[#1C2230] px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#252B38] transition-colors cursor-pointer"
                  >
                    Resend verification email
                  </button>
                  <button
                    type="button"
                    onClick={onRefreshVerification}
                    className="rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3.5 py-1.5 text-xs font-medium text-[#A78BFA] hover:bg-[#8B5CF6]/20 transition-colors cursor-pointer"
                  >
                    I&apos;ve verified — refresh
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#252B38]/80 flex items-center justify-between gap-4">
              <p className="text-[13px] text-[#94A3B8]">
                Sign out from this browser session.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 rounded-lg border border-[#252B38] bg-[#1C2230] px-3.5 py-2 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#EF4444]/12 hover:text-[#EF4444] hover:border-[#EF4444]/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 pt-4 border-t border-[#252B38]/80 flex items-center gap-2.5 text-[13px] text-[#94A3B8]">
            <CheckCircle2 className="h-4 w-4 text-[#64748B] shrink-0" />
            <span>Currently browsing as Guest with local sample tasks.</span>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#252B38] bg-[#151923] p-6">
        <h2 className="font-display text-[16px] font-semibold text-[#F8FAFC]">
          Workspace Maintenance
        </h2>
        <p className="mt-1 text-[13px] text-[#94A3B8]">
          Remove finished tasks from your active list to keep things focused.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#252B38]/80">
          <p className="text-[13px] text-[#94A3B8] tabular-nums">
            {completedCount === 0
              ? 'No completed tasks to clear.'
              : `${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'} ready to clear.`}
          </p>
          <button
            type="button"
            onClick={onClearCompleted}
            disabled={completedCount === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-[#252B38] bg-[#1C2230] px-3.5 py-2 text-[13px] font-medium text-[#EF4444] hover:bg-[#EF4444]/12 hover:border-[#EF4444]/30 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear completed</span>
          </button>
        </div>
      </section>
    </div>
  );
}
