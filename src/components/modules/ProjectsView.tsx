import React, { useState } from 'react';
import { Plus, Trash2, Paperclip, CheckCircle2, Circle, FolderKanban } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import {
  PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  type Priority,
  type ProjectStatus,
} from '../../types/nexus';
import { formatJalaliNumeric, getTodayISO, toPersianDigits } from '../../utils/jalali';
import { JalaliDatePicker } from '../shared/JalaliDatePicker';

type ProjectViewMode = 'list' | 'kanban' | 'timeline';

export const ProjectsView: React.FC = () => {
  const {
    state,
    addProject,
    updateProject,
    deleteProject,
    toggleProjectMilestone,
    addProjectMilestone,
    addAttachment,
    deleteAttachment,
  } = useNexus();

  const [viewMode, setViewMode] = useState<ProjectViewMode>('list');
  const [showForm, setShowForm] = useState(false);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const today = getTodayISO();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goalId, setGoalId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [deadline, setDeadline] = useState(today);
  const [priority, setPriority] = useState<Priority>('high');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addProject({
      name: name.trim(),
      description: description.trim(),
      goalId: goalId || undefined,
      startDate,
      deadline,
      priority,
      status: 'active',
      progress: 0,
      notes: '',
      milestones: [],
    });
    setName('');
    setDescription('');
    setShowForm(false);
  };

  const handleFileUpload = (projectId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addAttachment({
        entityType: 'project',
        entityId: projectId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const kanbanStatuses: ProjectStatus[] = ['planning', 'active', 'on_hold', 'completed'];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">مدیریت پروژه‌ها</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            پیگیری نقاط عطف، وظایف زیرمجموعه، پیوست‌ها و خط زمانی پروژه‌ها
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
            {(
              [
                ['list', 'لیست'],
                ['kanban', 'کانبان'],
                ['timeline', 'خط زمانی'],
              ] as Array<[ProjectViewMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  viewMode === mode
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            <span>پروژه جدید</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                نام پروژه
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                هدف مرتبط
              </label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              >
                <option value="">بدون هدف متصل</option>
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <JalaliDatePicker label="تاریخ شروع" value={startDate} onChange={setStartDate} />
            <JalaliDatePicker label="مهلت نهایی" value={deadline} onChange={setDeadline} />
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
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              شرح پروژه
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
              ایجاد پروژه
            </button>
          </div>
        </form>
      )}

      {state.projects.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center">
          <FolderKanban className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">هنوز پروژه‌ای ثبت نشده است.</p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.projects.map((p) => {
            const pTasks = state.tasks.filter((t) => t.projectId === p.id);
            const pCompleted = pTasks.filter((t) => t.status === 'completed').length;
            const pAttachments = state.attachments.filter(
              (a) => a.entityType === 'project' && a.entityId === p.id
            );

            return (
              <article
                key={p.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{p.name}</h3>
                    <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                      {PROJECT_STATUS_LABELS[p.status]} · اولویت {PRIORITY_LABELS[p.priority]} · شروع{' '}
                      {formatJalaliNumeric(p.startDate)} · مهلت {formatJalaliNumeric(p.deadline)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteProject(p.id)}
                    aria-label="حذف پروژه"
                    className="p-2 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {p.description && (
                  <p className="text-xs leading-6 text-zinc-600 dark:text-zinc-400">{p.description}</p>
                )}

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-zinc-500">
                      پیشرفت پروژه ({toPersianDigits(pCompleted)} از {toPersianDigits(pTasks.length)} وظیفه)
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {toPersianDigits(p.progress)}٪
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>

                {/* Milestones */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                    نقاط عطف
                  </p>
                  <div className="space-y-1.5">
                    {p.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleProjectMilestone(p.id, m.id)}
                        className="w-full flex items-center gap-2 text-right text-xs py-1"
                      >
                        {m.isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                        )}
                        <span className={m.isCompleted ? 'line-through text-zinc-400' : ''}>
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={milestoneInputs[p.id] || ''}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="نقطه عطف جدید..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = (milestoneInputs[p.id] || '').trim();
                        if (!txt) return;
                        addProjectMilestone(p.id, txt);
                        setMilestoneInputs((prev) => ({ ...prev, [p.id]: '' }));
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                    >
                      افزودن
                    </button>
                  </div>
                </div>

                {/* Attachments & Status */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>افزودن پیوست ({toPersianDigits(pAttachments.length)})</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleFileUpload(p.id, e)}
                    />
                  </label>

                  <select
                    value={p.status}
                    onChange={(e) => updateProject(p.id, { status: e.target.value as ProjectStatus })}
                    className="bg-transparent text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {PROJECT_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                {pAttachments.length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    {pAttachments.map((att) => (
                      <div key={att.id} className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                        <a href={att.dataUrl} download={att.fileName} className="hover:underline truncate">
                          {att.fileName}
                        </a>
                        <button
                          type="button"
                          onClick={() => deleteAttachment(att.id)}
                          className="text-rose-500 hover:underline text-[11px]"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {kanbanStatuses.map((statusKey) => {
            const colProjects = state.projects.filter((p) => p.status === statusKey);
            return (
              <div
                key={statusKey}
                className="bg-zinc-100/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {PROJECT_STATUS_LABELS[statusKey]}
                  </h3>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {toPersianDigits(colProjects.length)}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colProjects.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 space-y-2"
                    >
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{p.name}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        پیشرفت {toPersianDigits(p.progress)}٪ · مهلت {formatJalaliNumeric(p.deadline)}
                      </p>
                      <select
                        value={p.status}
                        onChange={(e) => updateProject(p.id, { status: e.target.value as ProjectStatus })}
                        className="w-full text-xs px-2 py-1 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                      >
                        {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {PROJECT_STATUS_LABELS[st]}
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
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            خط زمانی پروژه‌ها (بر اساس تاریخ شمسی)
          </h3>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {state.projects.map((p) => (
              <div key={p.id} className="py-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{p.name}</span>
                  <span className="text-zinc-500 tabular-nums">
                    {formatJalaliNumeric(p.startDate)} تا {formatJalaliNumeric(p.deadline)}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${Math.max(8, p.progress)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
