import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Target } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  GOAL_HORIZON_LABELS,
  PRIORITY_LABELS,
  type GoalHorizon,
  type Priority,
} from '../../types/nexus';
import { formatJalaliNumeric, getTodayISO, toPersianDigits } from '../../utils/jalali';
import { JalaliDatePicker } from '../shared/JalaliDatePicker';

export const GoalsView: React.FC = () => {
  const { state, addGoal, deleteGoal, toggleGoalMilestone, addGoalMilestone, updateGoal } = useNexus();
  const [horizonFilter, setHorizonFilter] = useState<'all' | GoalHorizon>('all');
  const [showForm, setShowForm] = useState(false);
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});

  const today = getTodayISO();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('monthly');
  const [category, setCategory] = useState('حرفه‌ای');
  const [priority, setPriority] = useState<Priority>('high');
  const [startDate, setStartDate] = useState(today);
  const [targetDate, setTargetDate] = useState(today);
  const [notes, setNotes] = useState('');

  const filtered = state.goals.filter((g) => horizonFilter === 'all' || g.horizon === horizonFilter);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title: title.trim(),
      description: description.trim(),
      horizon,
      category,
      priority,
      startDate,
      targetDate,
      progress: 0,
      status: 'active',
      notes: notes.trim(),
      milestones: [],
    });
    setTitle('');
    setDescription('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">مدیریت اهداف</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            تعریف اهداف بلندمدت تا روزانه و تقسیم آن‌ها به نقاط عطف قابل سنجش
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>هدف جدید</span>
        </button>
      </div>

      {/* Horizon Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-x-auto">
        <button
          type="button"
          onClick={() => setHorizonFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
            horizonFilter === 'all'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          همه ({toPersianDigits(state.goals.length)})
        </button>
        {(Object.keys(GOAL_HORIZON_LABELS) as GoalHorizon[]).map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHorizonFilter(h)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              horizonFilter === h
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {GOAL_HORIZON_LABELS[h]}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                عنوان هدف
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تسلط بر یادگیری عمیق"
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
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
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                افق زمانی
              </label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                {(Object.keys(GOAL_HORIZON_LABELS) as GoalHorizon[]).map((h) => (
                  <option key={h} value={h}>
                    {GOAL_HORIZON_LABELS[h]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                اولویت
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
            <JalaliDatePicker label="تاریخ شروع" value={startDate} onChange={setStartDate} />
            <JalaliDatePicker label="تاریخ هدف" value={targetDate} onChange={setTargetDate} />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              توضیحات و انگیزه
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              ثبت هدف
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <Target className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            هنوز هدفی در این بازه زمانی ثبت نشده است.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((goal) => {
            const linkedProjects = state.projects.filter((p) => p.goalId === goal.id);
            const linkedTasks = state.tasks.filter((t) => t.goalId === goal.id);
            return (
              <article
                key={goal.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                        {goal.title}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                        {GOAL_HORIZON_LABELS[goal.horizon]} · {goal.category} · اولویت{' '}
                        {PRIORITY_LABELS[goal.priority]} · سررسید {formatJalaliNumeric(goal.targetDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label="حذف هدف"
                      className="p-2 text-zinc-400 hover:text-rose-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {goal.description && (
                    <p className="text-xs leading-6 text-zinc-600 dark:text-zinc-400 mt-3">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-zinc-500">میزان پیشرفت</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {toPersianDigits(goal.progress)}٪
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones */}
                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                      نقاط عطف ({toPersianDigits(goal.milestones.filter((m) => m.isCompleted).length)} از{' '}
                      {toPersianDigits(goal.milestones.length)})
                    </p>
                    <div className="space-y-1.5">
                      {goal.milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleGoalMilestone(goal.id, m.id)}
                          className="w-full flex items-center gap-2 text-right py-1 text-xs hover:text-indigo-600"
                        >
                          {m.isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                          )}
                          <span className={m.isCompleted ? 'line-through text-zinc-400' : 'text-zinc-700 dark:text-zinc-300'}>
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={newMilestoneText[goal.id] || ''}
                        onChange={(e) =>
                          setNewMilestoneText((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        placeholder="افزودن نقطه عطف جدید..."
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (newMilestoneText[goal.id] || '').trim();
                          if (!txt) return;
                          addGoalMilestone(goal.id, txt);
                          setNewMilestoneText((prev) => ({ ...prev, [goal.id]: '' }));
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                      >
                        افزودن
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
                  <span>
                    {toPersianDigits(linkedProjects.length)} پروژه مرتبط · {toPersianDigits(linkedTasks.length)} وظیفه
                  </span>
                  <select
                    value={goal.status}
                    onChange={(e) => updateGoal(goal.id, { status: e.target.value as typeof goal.status })}
                    className="bg-transparent text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none"
                  >
                    <option value="active">فعال</option>
                    <option value="completed">تکمیل‌شده</option>
                    <option value="paused">متوقف</option>
                    <option value="archived">بایگانی</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
