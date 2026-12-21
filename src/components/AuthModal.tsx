import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TASK_CONSTRAINTS } from '../types/task';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signup' | 'signin';
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. In the Firebase Console, go to Authentication > Sign-in method and enable Email/Password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error
        ? err.message
        : 'Authentication failed. Please try again.';
  }
}

export function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const { signInWithGoogle, signUpWithEmail, signInWithEmail } = useAuth();
  const [mode, setMode] = useState<'signup' | 'signin'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setFullName('');
      setEmail('');
      setPassword('');
      const frame = requestAnimationFrame(() => {
        firstInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const name = await signInWithGoogle();
      onSuccess(`Welcome, ${name.split(' ')[0]}!`);
      onClose();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      const trimmedName = fullName.trim().slice(0, TASK_CONSTRAINTS.DISPLAY_NAME_MAX);
      if (trimmedName.length < TASK_CONSTRAINTS.DISPLAY_NAME_MIN) {
        setError('Please enter your name so we can personalize your dashboard.');
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await signUpWithEmail(trimmedName, trimmedEmail, password);
        const firstName = result.name.split(' ')[0];
        onSuccess(
          result.needsVerification
            ? `Account created for ${firstName}. Check your inbox to verify your email.`
            : `Welcome to TaskFlow, ${firstName}!`,
        );
        onClose();
      } catch (err) {
        setError(getFriendlyAuthError(err));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const name = await signInWithEmail(trimmedEmail, password);
      onSuccess(`Welcome back, ${name.split(' ')[0]}!`);
      onClose();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 animate-backdrop-in"
        onClick={isSubmitting ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[420px] rounded-2xl border border-[#252B38] bg-[#151923] p-6 shadow-2xl animate-modal-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-[18px] font-semibold text-[#F8FAFC]"
            >
              {mode === 'signup' ? 'Create your account' : 'Sign in to TaskFlow'}
            </h2>
            <p className="mt-1 text-[13px] text-[#94A3B8]">
              {mode === 'signup'
                ? 'Save your tasks securely and personalize your workspace.'
                : 'Welcome back. Pick up right where you left off.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close authentication modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1C2230] hover:text-[#F8FAFC] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-[#252B38] bg-[#10131B] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`rounded-md py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#1C2230] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`rounded-md py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-[#1C2230] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Sign In
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={isSubmitting}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#252B38] bg-[#1C2230] px-4 py-2.5 text-[13.5px] font-medium text-[#F8FAFC] hover:bg-[#252B38] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 cursor-pointer disabled:opacity-60"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-[#252B38]" />
          <span className="text-[11.5px] font-medium text-[#64748B]">or continue with email</span>
          <span className="h-px flex-1 bg-[#252B38]" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-[13px] font-medium text-[#F8FAFC]"
              >
                Full name
              </label>
              <input
                ref={firstInputRef}
                id="auth-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (error) setError('');
                }}
                placeholder="Your name"
                maxLength={TASK_CONSTRAINTS.DISPLAY_NAME_MAX}
                className="mt-1.5 block w-full rounded-lg border border-[#252B38] bg-[#10131B] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-[13px] font-medium text-[#F8FAFC]"
            >
              Email address
            </label>
            <input
              ref={mode === 'signin' ? firstInputRef : undefined}
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              placeholder="you@example.com"
              className="mt-1.5 block w-full rounded-lg border border-[#252B38] bg-[#10131B] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[13px] font-medium text-[#F8FAFC]"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError('');
              }}
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
              className="mt-1.5 block w-full rounded-lg border border-[#252B38] bg-[#10131B] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus-visible:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/30"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs leading-relaxed text-[#FCA5A5]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#8B5CF6] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 cursor-pointer disabled:opacity-60"
          >
            {isSubmitting
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
