import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Trash2,
  Link2,
  Clock,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
  TASK_STATUS_LABELS,
  type Priority,
  type RecurrenceRule,
  type Task,
  type TaskStatus,
} from '../../types/nexus';
import {
  PERSIAN_WEEKDAYS_SHORT,
  formatJalaliMonthYear,
  formatJalaliNumeric,
  formatTime24Fa,
  getJalaliMonthGrid,
  getJalaliYearMonth,
  getTodayISO,
  jalaliToDate,
  shiftJalaliMonth,
  toPersianDigits,
} from '../../utils/jalali';
import { JalaliDatePicker } from '../shared/JalaliDatePicker';

type TaskViewTab = 'today' | 'upcoming' | 'overdue' | 'list' | 'kanban' | 'priority' | 'calendar';

export const TasksView: React.FC = () => {
  const { state, addTask, updateTask, deleteTask, setTaskStatus, toggleSubtask } = useNexus();
  const [activeTab, setActiveTab] = useState<TaskViewTab>('list');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);

  const today = getTodayISO();
  const ym = getJalaliYearMonth(today);
  const [calYear, setCalYear] = useState(ym.year);
  const [calMonth, setCalMonth] = useState(ym.month);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('کار');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [scheduledStartTime, setScheduledStartTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [goalId, setGoalId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dependencyTaskId, setDependencyTaskId] = useState('');
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>('none');
  const [tagsText, setTagsText] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const [subtasksDraft, setSubtasksDraft] = useState<string[]>([]);

  const filteredTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tags.some((tg) => tg.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;

      if (activeTab === 'today') return t.dueDate === today;
      if (activeTab === 'upcoming') return Boolean(t.dueDate && t.dueDate > today && t.status !== 'completed');
      if (activeTab === 'overdue') {
        return Boolean(t.dueDate && t.dueDate < today && t.status !== 'completed' && t.status !== 'cancelled');
      }
      return true;
    });
  }, [state.tasks, search, projectFilter, activeTab, today]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'عمومی',
      priority,
      status,
      startDate,
      dueDate,
      scheduledStartTime: scheduledStartTime || undefined,
      estimatedMinutes: Math.max(5, estimatedMinutes),
      actualMinutes: 0,
      goalId: goalId || undefined,
      projectId: projectId || undefined,
      dependencyTaskId: dependencyTaskId || undefined,
      recurrenceRule,
      tags: tagsText
        .split('،')
        .join(',')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: '',
      subtasks: subtasksDraft.map((st, idx) => ({
        id: `sub-${Date.now()}-${idx}`,
        title: st,
        isCompleted: false,
      })),
    });
    setTitle('');
    setDescription('');
    setSubtasksDraft([]);
    setTagsText('');
    setShowModal(false);
  };

  const renderTaskRow = (t: Task) => {
    const dep = t.dependencyTaskId ? state.tasks.find((d) => d.id === t.dependencyTaskId) : null;
    const isBlocked = dep && dep.status !== 'completed';
    const isOverdue = t.dueDate && t.dueDate < today && t.status !== 'completed' && t.status !== 'cancelled';

    return (
      <div
        key={t.id}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => setTaskStatus(t.id, t.status === 'completed' ? 'todo' : 'completed')}
            className="flex items-start gap-2.5 text-right flex-1 min-w-0"
          >
            {t.status === 'completed' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-semibold ${
                  t.status === 'completed'
                    ? 'line-through text-zinc-400'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {t.title}
              </p>
              <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                {t.category} · اولویت{' '}
                <span
                  className={
                    t.priority === 'urgent'
                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                      : t.priority === 'high'
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : ''
                  }
                >
                  {PRIORITY_LABELS[t.priority]}
                </span>{' '}
                · سررسید{' '}
                <span className={isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                  {formatJalaliNumeric(t.dueDate)}
                </span>
                {t.scheduledStartTime ? ` · ساعت ${formatTime24Fa(t.scheduledStartTime)}` : ''} · تخمین{' '}
                {toPersianDigits(t.estimatedMinutes)} دقیقه
                {t.recurrenceRule !== 'none' ? ` · تکرار ${RECURRENCE_LABELS[t.recurrenceRule]}` : ''}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={t.status}
              onChange={(e) => setTaskStatus(t.id, e.target.value as TaskStatus)}
              className="text-xs px-2 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((st) => (
                <option key={st} value={st}>
                  {TASK_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => deleteTask(t.id)}
              aria-label="حذف وظیفه"
              className="p-2 text-zinc-400 hover:text-rose-600"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {t.description && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400 pr-7">{t.description}</p>
        )}

        {dep && (
          <div className="pr-7 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
            <Link2 className="w-3.5 h-3.5" />
            <span>
              وابسته به: {dep.title} ({isBlocked ? 'در انتظار تکمیل' : 'آماده'})
            </span>
          </div>
        )}

        {t.subtasks.length > 0 && (
          <div className="pr-7 pt-1 space-y-1">
            {t.subtasks.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => toggleSubtask(t.id, st.id)}
                className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 hover:text-indigo-600"
              >
                {st.isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span className={st.isCompleted ? 'line-through text-zinc-400' : ''}>{st.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const allStatuses: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'on_hold', 'completed', 'cancelled'];
  const allPriorities: Priority[] = ['urgent', 'high', 'medium', 'low'];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">مدیریت وظایف</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            سازمان‌دهی وظایف، زیروظایف، وابستگی‌ها و قوانین تکرار شمسی
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>وظیفه جدید</span>
        </button>
      </div>

      {/* Views + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-x-auto">
          {(
            [
              ['list', 'لیست'],
              ['today', 'امروز'],
              ['upcoming', 'پیش‌رو'],
              ['overdue', 'معوقه'],
              ['kanban', 'کانبان'],
              ['priority', 'اولویت'],
              ['calendar', 'تقویم'],
            ] as Array<[TaskViewTab, string]>
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                activeTab === tab
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در وظایف..."
              className="w-full min-h-[38px] pr-9 pl-3 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
          >
            <option value="all">همه پروژه‌ها</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* View Rendering */}
      {activeTab === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {allStatuses.map((st) => {
            const items = filteredTasks.filter((t) => t.status === st);
            return (
              <div
                key={st}
                className="bg-zinc-100/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {TASK_STATUS_LABELS[st]}
                  </span>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {toPersianDigits(items.length)}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => (
                    <div
                      key={t.id}
                      className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 space-y-2"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        {PRIORITY_LABELS[t.priority]} · {formatJalaliNumeric(t.dueDate)}
                      </p>
                      <select
                        value={t.status}
                        onChange={(e) => setTaskStatus(t.id, e.target.value as TaskStatus)}
                        className="w-full text-[11px] px-2 py-1 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                      >
                        {allStatuses.map((s) => (
                          <option key={s} value={s}>
                            {TASK_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'priority' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {allPriorities.map((pr) => {
            const items = filteredTasks.filter((t) => t.priority === pr);
            return (
              <div
                key={pr}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    اولویت {PRIORITY_LABELS[pr]}
                  </span>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {toPersianDigits(items.length)}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setTaskStatus(t.id, t.status === 'completed' ? 'todo' : 'completed')
                        }
                        className="flex items-center gap-2 text-right min-w-0"
                      >
                        {t.status === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                        )}
                        <span className="text-xs truncate">{t.title}</span>
                      </button>
                      <span className="text-[11px] text-zinc-500 tabular-nums shrink-0">
                        {formatJalaliNumeric(t.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'calendar' ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => {
                const s = shiftJalaliMonth(calYear, calMonth, -1);
                setCalYear(s.year);
                setCalMonth(s.month);
              }}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-bold">{formatJalaliMonthYear(jalaliToDate(calYear, calMonth, 1))}</h3>
            <button
              type="button"
              onClick={() => {
                const s = shiftJalaliMonth(calYear, calMonth, 1);
                setCalYear(s.year);
                setCalMonth(s.month);
              }}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-zinc-500 mb-2">
            {PERSIAN_WEEKDAYS_SHORT.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {getJalaliMonthGrid(calYear, calMonth).map((cell) => {
              const dayTasks = filteredTasks.filter((t) => t.dueDate === cell.iso);
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[84px] p-1.5 rounded-lg border text-right ${
                    cell.isToday
                      ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20'
                      : 'border-zinc-100 dark:border-zinc-800'
                  } ${!cell.inCurrentMonth ? 'opacity-40' : ''}`}
                >
                  <div className="text-[11px] font-semibold tabular-nums mb-1">
                    {toPersianDigits(cell.jDay)}
                  </div>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 2).map((dt) => (
                      <div
                        key={dt.id}
                        className="text-[10px] truncate px-1 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200"
                      >
                        {dt.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <div className="text-[10px] text-zinc-400 tabular-nums">
                        +{toPersianDigits(dayTasks.length - 2)} مورد دیگر
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <Clock className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            وظیفه‌ای مطابق فیلتر انتخابی یافت نشد.
          </p>
        </div>
      ) : (
        <div className="space-y-3">{filteredTasks.map(renderTaskRow)}</div>
      )}

      {/* Create Task Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              ایجاد وظیفه کامل
            </h3>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    عنوان وظیفه
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>
                <JalaliDatePicker label="تاریخ شروع" value={startDate} onChange={setStartDate} />
                <JalaliDatePicker label="تاریخ سررسید" value={dueDate} onChange={setDueDate} />

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    اولویت
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    {allPriorities.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    وضعیت
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    {allStatuses.map((s) => (
                      <option key={s} value={s}>
                        {TASK_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    تخمین مدت زمان (دقیقه)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    ساعت شروع برنامه‌ریزی‌شده (اختیاری)
                  </label>
                  <input
                    type="time"
                    value={scheduledStartTime}
                    onChange={(e) => setScheduledStartTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    پروژه مرتبط
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    <option value="">بدون پروژه</option>
                    {state.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    هدف مرتبط
                  </label>
                  <select
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    <option value="">بدون هدف</option>
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    قانون تکرار
                  </label>
                  <select
                    value={recurrenceRule}
                    onChange={(e) => setRecurrenceRule(e.target.value as RecurrenceRule)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    {(Object.keys(RECURRENCE_LABELS) as RecurrenceRule[]).map((r) => (
                      <option key={r} value={r}>
                        {RECURRENCE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    وابسته به وظیفه پیش‌نیاز
                  </label>
                  <select
                    value={dependencyTaskId}
                    onChange={(e) => setDependencyTaskId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    <option value="">بدون وابستگی</option>
                    {state.tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    دسته‌بندی
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    برچسب‌ها (جدا شده با ویرگول)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="مثال: فوری، طراحی"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    توضیحات
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    زیروظایف
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={subtaskInput}
                      onChange={(e) => setSubtaskInput(e.target.value)}
                      placeholder="عنوان زیروظیفه..."
                      className="flex-1 min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!subtaskInput.trim()) return;
                        setSubtasksDraft((prev) => [...prev, subtaskInput.trim()]);
                        setSubtaskInput('');
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                    >
                      افزودن
                    </button>
                  </div>
                  {subtasksDraft.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {subtasksDraft.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  ثبت وظیفه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
