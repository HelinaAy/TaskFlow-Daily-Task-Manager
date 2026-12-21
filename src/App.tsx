/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { Mail, Menu, Plus } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { StatsGrid } from './components/StatsGrid';
import { TaskList } from './components/TaskList';
import { TaskModal } from './components/TaskModal';
import { Toast, type ToastMessage } from './components/Toast';
import { useAuth } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  INITIAL_TASKS,
  TASK_CONSTRAINTS,
  type NavSection,
  type Task,
  type TaskFilter,
  type TaskPriority,
} from './types/task';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  tasks: 'My Tasks',
  completed: 'Completed',
  settings: 'Settings',
};

function getGreeting(name: string | null): string {
  const hour = new Date().getHours();
  const base =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (!name) return `${base}!`;
  const firstName = name.trim().split(/\s+/)[0];
  return firstName ? `${base}, ${firstName}!` : `${base}!`;
}

function formatCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function toIsoDate(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

export default function App() {
  const {
    user,
    authReady,
    displayName,
    email,
    photoURL,
    emailVerified,
    updateDisplayName,
    resendVerificationEmail,
    refreshAuthUser,
    signOut,
  } = useAuth();

  const [localTasks, setLocalTasks] = useState<Task[]>(INITIAL_TASKS);
  const [cloudTasks, setCloudTasks] = useState<Task[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isSavingTask, setIsSavingTask] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [isDeletingTask, setIsDeletingTask] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'signin'>('signup');

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const canSyncCloud = Boolean(user && emailVerified);
  const activeUid = user?.uid ?? null;

  // Live Firestore sync strictly gated on verified authenticated user.
  useEffect(() => {
    if (!authReady || !canSyncCloud || !activeUid) {
      setCloudTasks([]);
      setIsLoadingCloud(false);
      return;
    }

    setIsLoadingCloud(true);
    const collectionPath = `users/${activeUid}/tasks`;
    const q = query(
      collection(db, 'users', activeUid, 'tasks'),
      where('ownerId', '==', activeUid),
      limit(100),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: Task[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const rawPriority = data.priority;
          const priority: TaskPriority =
            rawPriority === 'low' || rawPriority === 'medium' || rawPriority === 'high'
              ? rawPriority
              : 'medium';
          return {
            id: docSnap.id,
            title: typeof data.title === 'string' ? data.title : 'Untitled task',
            description: typeof data.description === 'string' ? data.description : '',
            completed: Boolean(data.completed),
            priority,
            dueDate: typeof data.dueDate === 'string' ? data.dueDate : '',
            createdAt: toIsoDate(data.createdAt),
          };
        });
        loaded.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setCloudTasks(loaded);
        setIsLoadingCloud(false);
      },
      (error) => {
        setIsLoadingCloud(false);
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      },
    );

    return unsubscribe;
  }, [authReady, canSyncCloud, activeUid]);

  const tasks = canSyncCloud ? cloudTasks : localTasks;

  const totalCount = tasks.length;
  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks],
  );
  const pendingCount = totalCount - completedCount;

  const filteredTasks = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter === 'pending' && task.completed) return false;
      if (filter === 'completed' && !task.completed) return false;
      if (!queryLower) return true;
      return (
        task.title.toLowerCase().includes(queryLower) ||
        task.description.toLowerCase().includes(queryLower)
      );
    });
  }, [tasks, filter, searchQuery]);

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (section === 'overview' || section === 'tasks') {
      setFilter('all');
    } else if (section === 'completed') {
      setFilter('completed');
    }
  };

  const handleFilterChange = (nextFilter: TaskFilter) => {
    setFilter(nextFilter);
    if (activeSection === 'completed' && nextFilter !== 'completed') {
      setActiveSection('tasks');
    } else if (activeSection === 'tasks' && nextFilter === 'completed') {
      setActiveSection('completed');
    }
  };

  const openAuthModal = (mode: 'signup' | 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (payload: {
    title: string;
    description: string;
    priority: TaskPriority;
    dueDate: string;
  }) => {
    const title = payload.title.trim().slice(0, TASK_CONSTRAINTS.TITLE_MAX);
    const description = payload.description
      .trim()
      .slice(0, TASK_CONSTRAINTS.DESCRIPTION_MAX);
    const dueDate = TASK_CONSTRAINTS.DUE_DATE_PATTERN.test(payload.dueDate)
      ? payload.dueDate
      : '';

    setIsSavingTask(true);
    try {
      if (canSyncCloud && activeUid) {
        if (editingTask) {
          const taskPath = `users/${activeUid}/tasks/${editingTask.id}`;
          try {
            await updateDoc(doc(db, 'users', activeUid, 'tasks', editingTask.id), {
              title,
              description,
              priority: payload.priority,
              dueDate,
              updatedAt: serverTimestamp(),
            });
            showToast('success', 'Task updated');
          } catch (error) {
            showToast('error', 'Failed to update task');
            handleFirestoreError(error, OperationType.UPDATE, taskPath);
          }
        } else {
          const colPath = `users/${activeUid}/tasks`;
          try {
            await addDoc(collection(db, 'users', activeUid, 'tasks'), {
              ownerId: activeUid,
              title,
              description,
              completed: false,
              priority: payload.priority,
              dueDate,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            showToast('success', 'Task created');
          } catch (error) {
            showToast('error', 'Failed to create task');
            handleFirestoreError(error, OperationType.CREATE, colPath);
          }
        }
      } else {
        if (editingTask) {
          setLocalTasks((prev) =>
            prev.map((task) =>
              task.id === editingTask.id
                ? { ...task, title, description, priority: payload.priority, dueDate }
                : task,
            ),
          );
          showToast('success', 'Task updated');
        } else {
          const newTask: Task = {
            id: `task-${Date.now()}`,
            title,
            description,
            completed: false,
            priority: payload.priority,
            dueDate,
            createdAt: new Date().toISOString(),
          };
          setLocalTasks((prev) => [newTask, ...prev]);
          showToast('success', 'Task created');
        }
      }

      if (!editingTask && filter === 'completed') {
        setFilter('all');
        if (activeSection === 'completed') {
          setActiveSection('tasks');
        }
      }
      setIsTaskModalOpen(false);
      setEditingTask(null);
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleToggleComplete = async (id: string) => {
    const target = tasks.find((task) => task.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;

    if (canSyncCloud && activeUid) {
      const taskPath = `users/${activeUid}/tasks/${id}`;
      try {
        await updateDoc(doc(db, 'users', activeUid, 'tasks', id), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
        showToast(
          'success',
          nextCompleted ? 'Task marked complete' : 'Task reopened',
        );
      } catch (error) {
        showToast('error', 'Failed to update task status');
        handleFirestoreError(error, OperationType.UPDATE, taskPath);
      }
    } else {
      setLocalTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, completed: nextCompleted } : task,
        ),
      );
      showToast(
        'success',
        nextCompleted ? 'Task marked complete' : 'Task reopened',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setIsDeletingTask(true);
    try {
      if (canSyncCloud && activeUid) {
        const taskPath = `users/${activeUid}/tasks/${taskToDelete.id}`;
        try {
          await deleteDoc(doc(db, 'users', activeUid, 'tasks', taskToDelete.id));
          showToast('success', 'Task deleted');
        } catch (error) {
          showToast('error', 'Failed to delete task');
          handleFirestoreError(error, OperationType.DELETE, taskPath);
        }
      } else {
        setLocalTasks((prev) =>
          prev.filter((task) => task.id !== taskToDelete.id),
        );
        showToast('success', 'Task deleted');
      }
      setTaskToDelete(null);
    } finally {
      setIsDeletingTask(false);
    }
  };

  const handleClearCompleted = async () => {
    const completed = tasks.filter((task) => task.completed);
    if (completed.length === 0) return;

    if (canSyncCloud && activeUid) {
      const colPath = `users/${activeUid}/tasks`;
      try {
        const batch = writeBatch(db);
        completed.forEach((task) => {
          batch.delete(doc(db, 'users', activeUid, 'tasks', task.id));
        });
        await batch.commit();
        showToast('success', `Cleared ${completed.length} completed tasks`);
      } catch (error) {
        showToast('error', 'Failed to clear completed tasks');
        handleFirestoreError(error, OperationType.DELETE, colPath);
      }
    } else {
      setLocalTasks((prev) => prev.filter((task) => !task.completed));
      showToast('success', `Cleared ${completed.length} completed tasks`);
    }
  };

  const handleUpdateDisplayName = async (name: string) => {
    try {
      await updateDisplayName(name);
      showToast('success', 'Display name updated');
    } catch {
      showToast('error', 'Could not update display name');
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      showToast('success', 'Verification email sent');
    } catch {
      showToast('error', 'Could not send verification email yet. Try again shortly.');
    }
  };

  const handleRefreshVerification = async () => {
    try {
      const verified = await refreshAuthUser();
      if (verified) {
        showToast('success', 'Email verified! Cloud sync is now active.');
      } else {
        showToast('error', 'Email is still unverified. Check your inbox first.');
      }
    } catch {
      showToast('error', 'Could not refresh account status.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast('success', 'Signed out');
    } catch {
      showToast('error', 'Could not sign out');
    }
  };

  const greetingText = getGreeting(user ? displayName : null);
  const currentDateLabel = formatCurrentDate();
  const currentTitle = SECTION_TITLES[activeSection];

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        totalCount={totalCount}
        completedCount={completedCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isSignedIn={Boolean(user)}
        displayName={displayName}
        email={email}
        photoURL={photoURL}
        onOpenAuth={openAuthModal}
        onSignOut={handleSignOut}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#252B38] bg-[#0B0D12]/95 px-4 sm:px-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden h-9 w-9 -ml-1 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#1C2230] hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <span className="font-display text-[13.5px] font-medium text-[#94A3B8] truncate whitespace-nowrap">
              TaskFlow <span className="mx-1.5 text-[#334155]">/</span>{' '}
              <span className="text-[#F8FAFC] font-semibold">{currentTitle}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="inline-flex items-center rounded-lg bg-[#8B5CF6] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectSection('settings')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#252B38] bg-[#151923] px-3 py-1.5 text-[13px] font-medium text-[#F8FAFC] hover:bg-[#1C2230] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="max-w-[140px] truncate">{displayName.split(' ')[0]}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
          {user && !emailVerified && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/8 px-4 py-3 text-[13px]">
              <div className="flex items-start sm:items-center gap-2.5 text-[#FDE68A]">
                <Mail className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                <span>
                  Verify your email to sync tasks to the cloud. Changes are saved locally for this session until verified.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="rounded-md border border-[#252B38] bg-[#151923] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-[#1C2230] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Resend
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerification}
                  className="rounded-md bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Refresh
                </button>
              </div>
            </div>
          )}

          {activeSection === 'settings' ? (
            <>
              <div>
                <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-[-0.025em] text-[#F8FAFC]">
                  Settings
                </h1>
                <p className="mt-1.5 text-sm text-[#94A3B8]">
                  Manage your TaskFlow account and workspace preferences.
                </p>
              </div>

              <SettingsView
                isSignedIn={Boolean(user)}
                displayName={displayName}
                email={email}
                emailVerified={emailVerified}
                completedCount={completedCount}
                onUpdateDisplayName={handleUpdateDisplayName}
                onResendVerification={handleResendVerification}
                onRefreshVerification={handleRefreshVerification}
                onClearCompleted={handleClearCompleted}
                onOpenAuth={openAuthModal}
                onSignOut={handleSignOut}
              />
            </>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <p className="text-[12.5px] font-medium text-[#94A3B8] tabular-nums">
                    {currentDateLabel}
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[#F8FAFC]">
                    {greetingText}
                  </h1>
                  <p className="mt-1 text-sm text-[#94A3B8]">
                    Here&apos;s what&apos;s happening with your tasks today.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-lg bg-[#8B5CF6] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#7C3AED] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Task</span>
                </button>
              </div>

              {activeSection === 'overview' && (
                <StatsGrid
                  total={totalCount}
                  completed={completedCount}
                  pending={pendingCount}
                />
              )}

              <TaskList
                tasks={filteredTasks}
                filter={filter}
                onFilterChange={handleFilterChange}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                totalCount={totalCount}
                pendingCount={pendingCount}
                completedCount={completedCount}
                isLoading={isLoadingCloud}
                onToggleComplete={handleToggleComplete}
                onEdit={openEditModal}
                onDelete={setTaskToDelete}
                onCreateNew={openCreateModal}
              />
            </>
          )}
        </main>
      </div>

      <TaskModal
        isOpen={isTaskModalOpen}
        editingTask={editingTask}
        isSaving={isSavingTask}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <DeleteConfirmModal
        task={taskToDelete}
        isDeleting={isDeletingTask}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(message) => showToast('success', message)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
