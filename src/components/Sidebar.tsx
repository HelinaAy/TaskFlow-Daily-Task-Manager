import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronsUpDown,
  LayoutDashboard,
  ListTodo,
  LogIn,
  LogOut,
  Settings,
  UserPlus,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/task';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  totalCount: number;
  completedCount: number;
  isOpen: boolean;
  onClose: () => void;
  isSignedIn: boolean;
  displayName: string;
  email: string;
  photoURL: string;
  onOpenAuth: (mode: 'signup' | 'signin') => void;
  onSignOut: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Sidebar({
  activeSection,
  onSelectSection,
  totalCount,
  completedCount,
  isOpen,
  onClose,
  isSignedIn,
  displayName,
  email,
  photoURL,
  onOpenAuth,
  onSignOut,
}: SidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [photoURL]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const items: NavItemConfig[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'tasks', label: 'My Tasks', icon: ListTodo, count: totalCount },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, count: completedCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    setMenuOpen(false);
    onClose();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#10131B] border-r border-[#252B38]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#252B38]/80">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8B5CF6] text-white shrink-0"
            aria-hidden="true"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.25 8.25L6.5 11.5L12.75 4.75"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[16px] font-semibold tracking-[-0.02em] text-[#F8FAFC]">
            TaskFlow
          </span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1C2230] hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#8B5CF6]/15 text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:bg-[#1C2230]/75 hover:text-[#F8FAFC]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#A78BFA]'
                      : 'text-[#64748B] group-hover:text-[#94A3B8]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {typeof item.count === 'number' && (
                <span
                  className={`text-xs font-medium tabular-nums ml-2 shrink-0 ${
                    isActive ? 'text-[#A78BFA]' : 'text-[#64748B] group-hover:text-[#94A3B8]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#252B38]/80 relative" ref={menuRef}>
        {menuOpen && (
          <div
            role="menu"
            className="absolute bottom-[calc(100%+6px)] left-3 right-3 rounded-xl border border-[#252B38] bg-[#1C2230] p-1.5 shadow-2xl animate-modal-in z-20"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelect('settings')}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#252B38]/80 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="h-4 w-4 text-[#94A3B8]" />
              <span>Settings</span>
            </button>

            {isSignedIn ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onClose();
                  onSignOut();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onClose();
                    onOpenAuth('signup');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#A78BFA] hover:bg-[#8B5CF6]/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create account</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onClose();
                    onOpenAuth('signin');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#252B38]/80 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4 text-[#94A3B8]" />
                  <span>Sign in</span>
                </button>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-[#1C2230] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 cursor-pointer"
        >
          {photoURL && !imgFailed ? (
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-8 w-8 rounded-full object-cover shrink-0 border border-[#252B38]"
            />
          ) : (
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C2230] border border-[#252B38] text-xs font-semibold text-[#A78BFA]"
              aria-hidden="true"
            >
              {getInitials(displayName)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-[#F8FAFC] leading-tight">
              {displayName}
            </p>
            <p className="truncate text-[11.5px] text-[#94A3B8] leading-tight mt-0.5">
              {email}
            </p>
          </div>

          <ChevronsUpDown className="h-4 w-4 text-[#64748B] shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/60 animate-backdrop-in"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[82vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
