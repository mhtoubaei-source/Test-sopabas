import React, { useState } from 'react';
import {
  LayoutDashboard,
  Target,
  FolderKanban,
  CheckSquare,
  CalendarDays,
  CalendarClock,
  BookOpen,
  Repeat,
  Timer,
  FileText,
  BarChart3,
  Sparkles,
  Settings,
  Sun,
  Moon,
  Bell,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import type { ModuleId } from '../../types/nexus';
import { formatJalaliLong, toPersianDigits } from '../../utils/jalali';
import { OfflineIndicator, PWAInstallButton } from '../shared/PWAStatus';
import type { QuickCreateMode } from '../shared/QuickCreateModal';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const DESKTOP_NAV: NavItem[] = [
  { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard },
  { id: 'goals', label: 'اهداف', icon: Target },
  { id: 'projects', label: 'پروژه‌ها', icon: FolderKanban },
  { id: 'tasks', label: 'وظایف', icon: CheckSquare },
  { id: 'calendar', label: 'تقویم', icon: CalendarDays },
  { id: 'planner', label: 'برنامه روزانه', icon: CalendarClock },
  { id: 'study', label: 'مدیریت دروس', icon: BookOpen },
  { id: 'habits', label: 'عادت‌ها', icon: Repeat },
  { id: 'focus', label: 'تمرکز', icon: Timer },
  { id: 'notes', label: 'یادداشت‌ها', icon: FileText },
  { id: 'analytics', label: 'تحلیل عملکرد', icon: BarChart3 },
  { id: 'ai', label: 'دستیار هوشمند', icon: Sparkles },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

const MOBILE_BOTTOM_NAV: Array<{ id: ModuleId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'خانه', icon: LayoutDashboard },
  { id: 'planner', label: 'برنامه‌ریزی', icon: CalendarClock },
  { id: 'tasks', label: 'وظایف', icon: CheckSquare },
  { id: 'analytics', label: 'عملکرد', icon: BarChart3 },
  { id: 'ai', label: 'دستیار هوشمند', icon: Sparkles },
];

interface AppShellProps {
  children: React.ReactNode;
  onQuickCreate: (mode: QuickCreateMode) => void;
}

export const AppShell: React.FC<AppShellProps> = ({ children, onQuickCreate }) => {
  const { state, activeModule, setActiveModule, toggleTheme, markNotificationRead, markAllNotificationsRead } =
    useNexus();
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = state.notifications.filter((n) => !n.isRead).length;
  const activeNav = DESKTOP_NAV.find((n) => n.id === activeModule);
  const isDark =
    state.settings.theme === 'dark' ||
    (state.settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <OfflineIndicator />

      {/* Desktop Sidebar (RTL right side) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            className="flex items-center gap-2.5 text-right focus:outline-none"
          >
            <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-indigo-600 text-white flex items-center justify-center text-xs font-extrabold tracking-tight">
              N
            </div>
            <span className="text-base font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
              NEXUS
            </span>
          </button>
          <span className="text-[11px] text-zinc-400 tabular-nums">سیستم‌عامل زندگی</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
          <PWAInstallButton />
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0">
              {state.profile.fullName.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {state.profile.fullName}
              </p>
              <p className="text-[11px] text-zinc-500 truncate">{state.profile.roleTitle}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="منوی بیشتر"
              className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm lg:text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {activeNav?.label || 'NEXUS'}
              </h1>
              <p className="hidden sm:block text-[11px] text-zinc-500 tabular-nums">
                {formatJalaliLong(new Date())}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onQuickCreate('task')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>وظیفه سریع</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="اعلان‌ها"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 left-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {toPersianDigits(unreadCount)}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute left-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      اعلان‌ها ({toPersianDigits(unreadCount)} خوانده‌نشده)
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      خواندن همه
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
                    {state.notifications.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-4 text-center">اعلان جدیدی وجود ندارد.</p>
                    ) : (
                      state.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.actionModule) setActiveModule(n.actionModule);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-right p-2.5 rounded-lg border transition-colors ${
                            n.isRead
                              ? 'border-zinc-100 dark:border-zinc-800 opacity-70'
                              : 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20'
                          }`}
                        >
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1 leading-5">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تغییر تم"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 main tabs) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 items-center">
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile More Menu Drawer */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end">
          <div className="w-full rounded-t-3xl bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 p-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">تمامی ماژول‌های NEXUS</h2>
                <p className="text-xs text-zinc-500 mt-0.5">{formatJalaliLong(new Date())}</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mt-4">
              {DESKTOP_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-2 p-3 min-h-[76px] rounded-xl border text-center transition-colors ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onQuickCreate('task');
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-sm font-medium"
              >
                ایجاد وظیفه جدید
              </button>
              <PWAInstallButton compact />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
