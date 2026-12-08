import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useNexus } from '../../store/NexusContext';
import { formatDurationFa, toPersianDigits } from '../../utils/jalali';
import { buildPerformanceSeries, calculateProductivityBreakdown } from '../../utils/analytics';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const AnalyticsView: React.FC = () => {
  const { state } = useNexus();
  const [period, setPeriod] = useState<ReportPeriod>('weekly');

  const breakdown = calculateProductivityBreakdown(state);
  const daysCount = period === 'daily' ? 1 : period === 'weekly' ? 7 : period === 'monthly' ? 30 : 90;
  const series = buildPerformanceSeries(state, daysCount);

  const totalTasks = state.tasks.filter((t) => t.status !== 'cancelled');
  const completedTasks = totalTasks.filter((t) => t.status === 'completed');
  const overallTaskRate =
    totalTasks.length > 0 ? Math.round((completedTasks.length / totalTasks.length) * 100) : 0;

  const totalFocusMinutes = state.focusSessions
    .filter((f) => f.mode !== 'break')
    .reduce((s, f) => s + f.durationMinutes, 0);
  const totalStudyMinutes = state.studySessions.reduce((s, x) => s + x.durationMinutes, 0);

  const estimationComparison = totalTasks
    .filter((t) => t.actualMinutes > 0 || t.status === 'completed')
    .slice(0, 6)
    .map((t) => ({
      name: t.title.slice(0, 18) + (t.title.length > 18 ? '…' : ''),
      estimated: t.estimatedMinutes,
      actual: t.actualMinutes,
    }));

  const goalAvgProgress =
    state.goals.length > 0
      ? Math.round(state.goals.reduce((s, g) => s + g.progress, 0) / state.goals.length)
      : 0;

  const projectAvgProgress =
    state.projects.length > 0
      ? Math.round(state.projects.reduce((s, p) => s + p.progress, 0) / state.projects.length)
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            تحلیل عملکرد و گزارش‌ها
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            محاسبه شفاف بهره‌وری واقعی بدون اتکا به حجم ظاهری فعالیت‌ها
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
          {(
            [
              ['daily', 'روزانه'],
              ['weekly', 'هفتگی'],
              ['monthly', 'ماهانه'],
              ['yearly', 'سالانه'],
            ] as Array<[ReportPeriod, string]>
          ).map(([p, label]) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                period === p
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">نرخ کلی تکمیل وظایف</p>
          <p className="mt-1.5 text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {toPersianDigits(overallTaskRate)}٪
          </p>
          <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
            {toPersianDigits(completedTasks.length)} از {toPersianDigits(totalTasks.length)} وظیفه
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">کارایی تخمین زمانی</p>
          <p className="mt-1.5 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {toPersianDigits(breakdown.estimationAccuracyRate)}٪
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">تطابق زمان تخمینی با واقعی</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">پیشرفت اهداف و پروژه‌ها</p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {toPersianDigits(goalAvgProgress)}٪
          </p>
          <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
            میانگین پروژه‌ها: {toPersianDigits(projectAvgProgress)}٪
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-xs text-zinc-500">کل ساعات تمرکز و مطالعه</p>
          <p className="mt-1.5 text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {formatDurationFa(totalFocusMinutes + totalStudyMinutes)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
            تمرکز: {formatDurationFa(totalFocusMinutes)}
          </p>
        </div>
      </div>

      {/* Explainable Productivity Formula */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              فرمول شفاف محاسبه امتیاز بهره‌وری ({toPersianDigits(breakdown.totalScore)} از ۱۰۰)
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              امتیاز شما بر اساس کیفیت اجرا محاسبه می‌شود، نه صرفاً تعداد وظایف ثبت‌شده
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">۱. تکمیل وظایف برنامه‌ریزی‌شده (۴۰٪)</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-1">
              {toPersianDigits(breakdown.taskCompletionComponent)} از ۴۰ امتیاز
            </p>
          </div>
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">۲. پایبندی عادت‌ها (۲۵٪)</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-1">
              {toPersianDigits(breakdown.habitConsistencyComponent)} از ۲۵ امتیاز
            </p>
          </div>
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">۳. زمان تمرکز و مطالعه هدفمند (۲۰٪)</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-1">
              {toPersianDigits(breakdown.focusQualityComponent)} از ۲۰ امتیاز
            </p>
          </div>
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">۴. دقت تخمین زمانی (۱۵٪)</p>
            <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums mt-1">
              {toPersianDigits(breakdown.estimationAccuracyComponent)} از ۱۵ امتیاز
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">
            روند امتیاز بهره‌وری در بازه انتخابی
          </h3>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#71717a' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#71717a' }} />
                <Tooltip
                  formatter={(v: unknown) => [`${toPersianDigits(Number(v))} از ۱۰۰`, 'امتیاز']}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                />
                <Area
                  type="monotone"
                  dataKey="productivityScore"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">
            مقایسه زمان تخمینی در برابر زمان واقعی (دقیقه)
          </h3>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={estimationComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#71717a' }} />
                <YAxis tick={{ fontSize: 10, fill: '#71717a' }} />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    `${toPersianDigits(Number(v))} دقیقه`,
                    name === 'estimated' ? 'تخمینی' : 'واقعی',
                  ]}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
                />
                <Legend formatter={(v) => (v === 'estimated' ? 'زمان تخمینی' : 'زمان واقعی')} />
                <Bar dataKey="estimated" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">
          ساعات تمرکز و مطالعه روزانه (دقیقه)
        </h3>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#71717a' }} />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} />
              <Tooltip
                formatter={(v: unknown, name: unknown) => [
                  `${toPersianDigits(Number(v))} دقیقه`,
                  name === 'focusMinutes' ? 'تمرکز' : 'مطالعه',
                ]}
                contentStyle={{ borderRadius: '10px', fontSize: '12px', direction: 'rtl' }}
              />
              <Legend formatter={(v) => (v === 'focusMinutes' ? 'تمرکز' : 'مطالعه')} />
              <Bar dataKey="focusMinutes" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="studyMinutes" fill="#0D9488" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
