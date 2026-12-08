import React, { useState } from 'react';
import {
  Sparkles,
  CalendarClock,
  Activity,
  Compass,
  BookOpen,
  TrendingUp,
  Send,
  CheckCircle2,
  AlertCircle,
  History,
} from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import type { AISubsystem } from '../../types/nexus';
import { buildAIContextSummary } from '../../utils/aiContext';
import { formatJalaliNumeric, formatTime24Fa } from '../../utils/jalali';
import { SafeMarkdown } from '../shared/SafeMarkdown';

const SUBSYSTEMS: Array<{
  id: AISubsystem;
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'planner',
    title: 'برنامه‌ریز هوشمند',
    desc: 'تنظیم برنامه روزانه و هفتگی، رفع تداخل و زمان‌بندی مجدد',
    icon: CalendarClock,
  },
  {
    id: 'analyst',
    title: 'تحلیل‌گر رفتار',
    desc: 'شناسایی الگوهای بهره‌وری، وظایف معوقه و خطای تخمین',
    icon: Activity,
  },
  {
    id: 'coach',
    title: 'مربی شخصی',
    desc: 'توصیه‌های شخصی‌سازی‌شده برای ثبات، رشد و پیشگیری از فرسودگی',
    icon: Compass,
  },
  {
    id: 'study',
    title: 'دستیار مطالعه',
    desc: 'تحلیل شکاف مطالعه و تسلط، برنامه مرور و پیش‌بینی آمادگی آزمون',
    icon: BookOpen,
  },
  {
    id: 'prediction',
    title: 'موتور پیش‌بینی',
    desc: 'پیش‌بینی تاریخ اتمام پروژه‌ها، ریسک مهلت‌ها و بار کاری آینده',
    icon: TrendingUp,
  },
];

interface ChatMsg {
  role: 'user' | 'model';
  text: string;
}

export const AIAssistantView: React.FC = () => {
  const {
    state,
    addAIRecommendations,
    applyAIRecommendation,
    dismissAIRecommendation,
    addAIActionLog,
  } = useNexus();

  const [activeSubsystem, setActiveSubsystem] = useState<AISubsystem>('planner');
  const [focusPrompt, setFocusPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisOverview, setAnalysisOverview] = useState<{
    headline: string;
    overview: string;
  } | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([
    {
      role: 'model',
      text: 'سلام! من دستیار هوشمند NEXUS هستم و به تمام وظایف، اهداف، دروس، عادت‌ها و تقویم شمسی واقعی شما دسترسی دارم. چه کمکی می‌توانم انجام دهم؟',
    },
  ]);

  const runSubsystemAnalysis = async (subsystem: AISubsystem) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subsystem,
          contextSummary: buildAIContextSummary(state),
          userFocusQuestion: focusPrompt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'خطا در اجرای تحلیل هوشمند.');
        return;
      }

      setAnalysisOverview({
        headline: String(data.headline || 'نتیجه تحلیل هوشمند'),
        overview: String(data.overview || ''),
      });

      if (Array.isArray(data.recommendations)) {
        const recs = data.recommendations.map((r: Record<string, unknown>) => ({
          subsystem,
          title: String(r.title || 'پیشنهاد'),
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
                  buttonLabel: 'اعمال در سیستم',
                }
              : undefined,
        }));
        addAIRecommendations(recs);
        addAIActionLog({
          subsystem,
          actionTitle: `تحلیل ${SUBSYSTEMS.find((s) => s.id === subsystem)?.title}`,
          details: String(data.headline || ''),
          automated: false,
        });
      }
    } catch {
      setErrorMsg('امکان برقراری ارتباط با سرویس هوش مصنوعی وجود ندارد.');
    } finally {
      setLoading(false);
    }
  };

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setErrorMsg(null);
    const nextHistory: ChatMsg[] = [...chatHistory, { role: 'user', text: userMsg }];
    setChatHistory(nextHistory);
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: nextHistory,
          contextSummary: buildAIContextSummary(state),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'خطا در دریافت پاسخ گفتگو.');
        return;
      }
      setChatHistory((prev) => [...prev, { role: 'model', text: String(data.reply || '') }]);
    } catch {
      setErrorMsg('خطای شبکه در ارتباط با دستیار گفتگو.');
    } finally {
      setChatLoading(false);
    }
  };

  const pendingRecs = state.aiRecommendations.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            دستیار هوشمند و اتوماسیون NEXUS
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            پنج زیرسیستم تحلیلی و برنامه‌ریزی متصل به داده‌های واقعی شما با قدرت Gemini
          </p>
        </div>
        <span className="text-xs text-zinc-500">
          سطح اتوماسیون فعلی:{' '}
          <strong className="text-zinc-900 dark:text-zinc-100">
            {state.settings.aiAutomationLevel === 'auto_low_risk'
              ? 'خودکار (کم‌ریسک)'
              : state.settings.aiAutomationLevel === 'confirm'
              ? 'نیاز به تأیید کاربر'
              : 'دستی'}
          </strong>
        </span>
      </div>

      {/* 5 Subsystems Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SUBSYSTEMS.map((sub) => {
          const Icon = sub.icon;
          const active = activeSubsystem === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setActiveSubsystem(sub.id)}
              className={`p-3.5 rounded-xl border text-right transition-colors flex flex-col gap-2 ${
                active
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">{sub.title}</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-5">
                  {sub.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Analysis Control + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold">
                اجرای {SUBSYSTEMS.find((s) => s.id === activeSubsystem)?.title}
              </h3>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={focusPrompt}
                onChange={(e) => setFocusPrompt(e.target.value)}
                placeholder="پرسش یا تمرکز دلخواه (اختیاری، مثلاً: فردا ۳ ساعت وقت آزاد دارم چطور برنامه‌ریزی کنم؟)"
                className="flex-1 min-h-[42px] px-3 py-2 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
              <button
                type="button"
                onClick={() => runSubsystemAnalysis(activeSubsystem)}
                disabled={loading}
                className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
              >
                {loading ? 'در حال پردازش داده‌ها...' : 'شروع تحلیل و پیشنهاد'}
              </button>
            </div>

            {analysisOverview && (
              <div className="mt-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {analysisOverview.headline}
                </h4>
                <p className="text-xs leading-6 text-zinc-700 dark:text-zinc-300">
                  {analysisOverview.overview}
                </p>
              </div>
            )}
          </div>

          {/* Pending Actionable Recommendations */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              پیشنهادهای عملی در انتظار تأیید
            </h3>
            {pendingRecs.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">
                برای دریافت پیشنهادهای اجرایی، یکی از زیرسیستم‌های بالا را اجرا کنید.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingRecs.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {rec.title}
                      </h4>
                      <span className="text-[11px] text-indigo-600 dark:text-indigo-400 shrink-0">
                        {SUBSYSTEMS.find((s) => s.id === rec.subsystem)?.title}
                      </span>
                    </div>
                    <p className="text-xs leading-6 text-zinc-700 dark:text-zinc-300">{rec.summary}</p>
                    {rec.reasoning && (
                      <p className="text-[11px] text-zinc-500">دلیل داده‌محور: {rec.reasoning}</p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      {rec.suggestedAction && (
                        <button
                          type="button"
                          onClick={() => applyAIRecommendation(rec.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{rec.suggestedAction.buttonLabel}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => dismissAIRecommendation(rec.id)}
                        className="px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      >
                        رد کردن
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conversational AI Chat */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              گفتگوی آزاد با دستیار NEXUS
            </h3>
            <div className="space-y-3 max-h-80 overflow-y-auto p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
              {chatHistory.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl text-xs leading-6 ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white mr-8'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 ml-8'
                  }`}
                >
                  {m.role === 'user' ? m.text : <SafeMarkdown content={m.text} />}
                </div>
              ))}
              {chatLoading && (
                <p className="text-xs text-zinc-400 px-2">در حال نوشتن پاسخ...</p>
              )}
            </div>

            <form onSubmit={handleChatSend} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="درباره برنامه، اهداف، دروس یا عادت‌های خود بپرسید..."
                className="flex-1 min-h-[42px] px-3 py-2 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 flex items-center gap-1.5 text-xs font-medium"
              >
                <Send className="w-3.5 h-3.5" />
                <span>ارسال</span>
              </button>
            </form>
          </div>
        </div>

        {/* AI Action Logs */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-zinc-500" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              گزارش اقدامات هوشمند
            </h3>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[520px] overflow-y-auto">
            {state.aiActionLogs.map((log) => (
              <div key={log.id} className="py-3 space-y-1">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {log.actionTitle}
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-5">
                  {log.details}
                </p>
                <p className="text-[10px] text-zinc-400 tabular-nums">
                  {formatJalaliNumeric(log.createdAt.slice(0, 10))} · {formatTime24Fa(log.createdAt)} ·{' '}
                  {log.automated ? 'اتوماسیون خودکار' : 'تأیید کاربر'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
