import React, { useState } from 'react';
import {
  Plus,
  Target,
  BookOpen,
  Timer,
  FileText,
  CalendarPlus,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useNexus } from '../../store/NexusContext';
import {
  formatDurationFa,
  formatJalaliLong,
  formatJalaliNumeric,
  formatTime24Fa,
  getGreetingFa,
  getTodayISO,
  toPersianDigits,
} from '../../utils/jalali';
import { buildPerformanceSeries, calculateProductivityBreakdown } from '../../utils/analytics';
import { buildAIContextSummary } from '../../utils/aiContext';
import type { QuickCreateMode } from '../shared/QuickCreateModal';

interface DashboardViewProps {
  onQuickCreate: (mode: QuickCreateMode) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onQuickCreate }) => {
  const { state, setActiveModule, updateSettings, setTaskStatus, addAIRecommendations } = useNexus();
  const [customizing, setCustomizing] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummaryText, setAiSummaryText] = useState<string | null>(null);

  const today = getTodayISO();
  const breakdown = calculateProductivityBreakdown(state, today);
  const weeklySeries = buildPerformanceSeries(state, 7);

  const activeTasks = state.tasks.filter((t) => t.status !== 'cancelled');
  const todayTasks = activeTasks.filter((t) => t.dueDate === today);
  const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
  const remainingTasks = activeTasks.filter((t) => t.status !== 'completed').length;
  const overdueTasks = activeTasks.filter(
    (t) => t.status !== 'completed' && t.dueDate && t.dueDate < today
  );

  const activeGoals = state.goals.filter((g) => g.status === 'active');
  const todayEvents = state.calendarEvents
    .filter((e) => e.eventDate === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcomingDeadlines = [
    ...activeTasks
      .filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate >= today)
      .map((t) => ({ id: t.id, title: t.title, date: t.dueDate!, type: 'وظیفه' })),
    ...state.exams
      .filter((ex) => ex.examDate >= today)
      .map((ex) => ({ id: ex.id, title: ex.title, date: ex.examDate, type: 'آزمون' })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const widgets = state.settings.dashboardWidgets;

  const moveWidget = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= widgets.length) return;
    const next = [...widgets];
    const [removed] = next.splice(index, 1);
    next.splice(nextIdx, 0, removed);
    updateSettings({ dashboardWidgets: next });
  };

  const toggleWidget = (id: string) => {
    updateSettings({
      dashboardWidgets: widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    });
  };

  const refreshAIInsights = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subsystem: 'analyst',
          contextSummary: buildAIContextSummary(state),
          userFocusQuestion: 'تحلیل خلاصه بهره‌وری امروز و ۳ اولویت کلیدی پیشنهاد بده.',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'خطا در دریافت تحلیل هوشمند');
        return;
      }
      setAiSummaryText(data.overview || data.headline);
      if (Array.isArray(data.recommendations)) {
        addAIRecommendations(
          data.recommendations.map((r: Record<string, unknown>) => ({
            subsystem: 'analyst' as const,
            title: String(r.title || 'پیشنهاد هوشمند'),
            summary: String(r.summary || ''),
            reasoning: String(r.reasoning || ''),
            suggestedAction:
              r.actionType && r.actionType !== 'none'
                ? {
                    type: r.actionType as 'reschedule_overdue' | 'create_time_block' | 'create_task',
                    payload: {
                      title: r.suggestedTitle,
                      startTime: r.suggestedStartTime,
                      endTime: r.suggestedEndTime,
                      estimatedMinutes: r.estimatedMinutes,
                    },
                    buttonLabel: 'اعمال پیشنهاد',
                  }
                : undefined,
          }))
        );
      }
    } catch {
      setAiError('امکان برقراری ارتباط با سرور دستیار هوشمند وجود ندارد.');
    } finally {
      setAiLoading(false);
    }
  };

  const renderWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'summary_metrics':
        return (
          <section key="summary_metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
              <p className="text-xs text-zinc-500">امتیاز بهره‌وری امروز</p>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {toPersianDigits(breakdown.totalScore)}
                </span>
                <span className="text-xs text-zinc-400 tabular-nums">/ ۱۰۰</span>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                تکمیل امروز: {toPersianDigits(breakdown.taskCompletionRate)}٪
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
              <p className="text-xs text-zinc-500">وضعیت وظایف</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {toPersianDigits(completedToday)}
                </span>
                <span className="text-xs text-zinc-500 tabular-nums">
                  تکمیل‌شده از {toPersianDigits(todayTasks.length)}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                باقی‌مانده: {toPersianDigits(remainingTasks)} · معوقه:{' '}
                <span className={overdueTasks.length > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                  {toPersianDigits(overdueTasks.length)}
                </span>
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
              <p className="text-xs text-zinc-500">تمرکز و مطالعه امروز</p>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {toPersianDigits(breakdown.focusMinutesToday + breakdown.studyMinutesToday)}
                </span>
                <span className="text-xs text-zinc-500">دقیقه</span>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                تمرکز: {formatDurationFa(breakdown.focusMinutesToday)} · مطالعه:{' '}
                {formatDurationFa(breakdown.studyMinutesToday)}
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
              <p className="text-xs text-zinc-500">اهداف فعال و عادت‌ها</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {toPersianDigits(activeGoals.length)}
                </span>
                <span className="text-xs text-zinc-500">هدف فعال</span>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                پایبندی عادت‌های امروز: {toPersianDigits(breakdown.habitConsistencyRate)}٪
              </p>
            </div>
          </section>
        );

      case 'quick_actions':
        return (
          <section
            key="quick_actions"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4"
          >
            <h3 className="text-xs font-semibold text-zinc-500 mb-3">اقدامات سریع</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <button
                type="button"
                onClick={() => onQuickCreate('task')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>ایجاد وظیفه</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('goal')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <Target className="w-4 h-4 shrink-0 text-indigo-500" />
                <span>ایجاد هدف</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('study')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0 text-teal-500" />
                <span>ثبت جلسه مطالعه</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('focus')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <Timer className="w-4 h-4 shrink-0 text-amber-500" />
                <span>شروع تمرکز</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('note')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 shrink-0 text-sky-500" />
                <span>افزودن یادداشت</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('event')}
                className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <CalendarPlus className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>ایجاد رویداد</span>
              </button>
            </div>
          </section>
        );

      case 'today_schedule':
        return (
          <section
            key="today_schedule"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  برنامه زمان‌بندی امروز
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModule('calendar')}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  مشاهده تقویم
                </button>
              </div>
              {todayEvents.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  رویدادی برای امروز ثبت نشده است.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {todayEvents.map((ev) => (
                    <div key={ev.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {ev.category} · {ev.isTimeBlock ? 'بلوک تمرکز' : 'رویداد'}
                        </p>
                      </div>
                      <span className="text-xs font-mono-num text-zinc-600 dark:text-zinc-300 shrink-0 tabular-nums">
                        {formatTime24Fa(ev.startTime)} تا {formatTime24Fa(ev.endTime)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  وظایف امروز و سررسیدهای نزدیک
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModule('tasks')}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  همه وظایف
                </button>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {todayTasks.slice(0, 4).map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setTaskStatus(t.id, t.status === 'completed' ? 'todo' : 'completed')
                      }
                      className="flex items-center gap-2.5 text-right min-w-0 flex-1"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          t.status === 'completed'
                            ? 'text-emerald-600'
                            : 'text-zinc-300 dark:text-zinc-600'
                        }`}
                      />
                      <span
                        className={`text-sm truncate ${
                          t.status === 'completed'
                            ? 'line-through text-zinc-400'
                            : 'text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {t.title}
                      </span>
                    </button>
                    <span className="text-xs text-zinc-500 tabular-nums shrink-0">
                      {toPersianDigits(t.estimatedMinutes)} دقیقه
                    </span>
                  </div>
                ))}
                {upcomingDeadlines.slice(0, 3).map((d) => (
                  <div key={`dl-${d.id}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                        {d.title}
                      </p>
                      <p className="text-[11px] text-zinc-400">{d.type}</p>
                    </div>
                    <span className="text-xs text-zinc-500 tabular-nums shrink-0">
                      {formatJalaliNumeric(d.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'active_goals':
        return (
          <section
            key="active_goals"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">اهداف فعال</h3>
              <button
                type="button"
                onClick={() => setActiveModule('goals')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                مدیریت اهداف
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeGoals.slice(0, 3).map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                      {g.title}
                    </p>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                      {toPersianDigits(g.progress)}٪
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                    {g.category} · سررسید {formatJalaliNumeric(g.targetDate)}
                  </p>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'weekly_chart':
        return (
          <section
            key="weekly_chart"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  خلاصه عملکرد هفتگی
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  امتیاز بهره‌وری روزانه در ۷ روز اخیر بر اساس داده‌های واقعی ثبت‌شده
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('analytics')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                گزارش کامل
              </button>
            </div>
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#71717a' }} />
                  <Tooltip
                    formatter={(value: unknown) => [`${toPersianDigits(Number(value))} از ۱۰۰`, 'امتیاز بهره‌وری']}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e4e4e7',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="productivityScore"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fill="url(#dashScoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        );

      case 'ai_insights':
        return (
          <section
            key="ai_insights"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  بینش‌ها و تحلیل دستیار هوشمند
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshAIInsights}
                  disabled={aiLoading}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 disabled:opacity-50"
                >
                  {aiLoading ? 'در حال تحلیل...' : 'تحلیل زنده با Gemini'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModule('ai')}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                >
                  باز کردن دستیار
                </button>
              </div>
            </div>

            {aiError && (
              <div className="mb-3 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiSummaryText ? (
              <p className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">{aiSummaryText}</p>
            ) : (
              <div className="space-y-2 text-xs leading-6 text-zinc-600 dark:text-zinc-400">
                <p>
                  • امروز {toPersianDigits(overdueTasks.length)} وظیفه معوقه و{' '}
                  {toPersianDigits(todayTasks.length)} وظیفه زمان‌بندی‌شده دارید.
                </p>
                <p>
                  • دقت تخمین زمانی شما بر اساس وظایف تکمیل‌شده{' '}
                  {toPersianDigits(breakdown.estimationAccuracyRate)}٪ محاسبه شده است.
                </p>
                <p>
                  • برای دریافت برنامه پیشنهادی دقیق و تحلیل الگوهای رفتاری خود، دکمه «تحلیل زنده با Gemini» را بزنید.
                </p>
              </div>
            )}
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      {/* Greeting & Customize Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl lg:text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {getGreetingFa()}، {state.profile.fullName}
          </h2>
          <p className="text-xs text-zinc-500 mt-1 tabular-nums">
            {formatJalaliLong(today)} · آماده برای یک روز متمرکز و هدفمند
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCustomizing((c) => !c)}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{customizing ? 'بستن سفارشی‌سازی' : 'سفارشی‌سازی داشبورد'}</span>
        </button>
      </div>

      {customizing && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mb-3">
            چیدمان و نمایش ویجت‌های داشبورد
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {widgets.map((w, idx) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800"
              >
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                  {w.title}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, -1)}
                    disabled={idx === 0}
                    aria-label="انتقال به بالا"
                    className="p-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, 1)}
                    disabled={idx === widgets.length - 1}
                    aria-label="انتقال به پایین"
                    className="p-1 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWidget(w.id)}
                    aria-label="نمایش یا مخفی‌سازی"
                    className="p-1 text-indigo-600 dark:text-indigo-400"
                  >
                    {w.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {widgets.filter((w) => w.visible).map((w) => renderWidget(w.id))}
    </div>
  );
};
