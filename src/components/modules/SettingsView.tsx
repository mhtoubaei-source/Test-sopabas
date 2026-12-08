import React, { useState, useEffect } from 'react';
import { Download, Upload, RotateCcw, Cloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import type { AIAutomationLevel, ThemeMode } from '../../types/nexus';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { toPersianDigits } from '../../utils/jalali';

export const SettingsView: React.FC = () => {
  const {
    state,
    updateProfile,
    updateSettings,
    exportStateJson,
    importStateJson,
    resetToDemoData,
  } = useNexus();

  const [fullName, setFullName] = useState(state.profile.fullName);
  const [roleTitle, setRoleTitle] = useState(state.profile.roleTitle);
  const [email, setEmail] = useState(state.profile.email);
  const [savedMsg, setSavedMsg] = useState(false);

  // Optional Supabase Auth states
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setSupabaseUserEmail(data.user?.email || null);
    });
  }, []);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ fullName: fullName.trim(), roleTitle: roleTitle.trim(), email: email.trim() });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const handleExport = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importStateJson(String(reader.result || ''));
      setAuthMessage(ok ? 'پشتیبان با موفقیت بازیابی شد.' : 'فایل پشتیبان معتبر نیست.');
    };
    reader.readAsText(file);
  };

  const handleSupabaseAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthMessage(null);
    try {
      if (authMode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        setSupabaseUserEmail(data.user?.email || null);
        setAuthMessage('ورود با موفقیت انجام شد.');
      } else if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        setAuthMessage('حساب کاربری ایجاد شد. لطفاً ایمیل خود را بررسی کنید.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(authEmail);
        if (error) throw error;
        setAuthMessage('لینک بازیابی رمز عبور ارسال شد.');
      }
    } catch (err: unknown) {
      setAuthMessage((err as Error)?.message || 'خطا در احراز هویت Supabase.');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">تنظیمات و همگام‌سازی</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          مدیریت پروفایل، ظاهر برنامه، اتوماسیون هوشمند و پشتیبان‌گیری داده‌ها
        </p>
      </div>

      {/* Profile Settings */}
      <form
        onSubmit={handleProfileSave}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">پروفایل کاربری</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-zinc-500 mb-1">نام و نام خانوادگی</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">عنوان شغلی / تحصیلی</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">ایمیل</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </div>
        <div className="flex items-center justify-between">
          {savedMsg ? (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              تغییرات ذخیره شد
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            ذخیره پروفایل
          </button>
        </div>
      </form>

      {/* Theme, Work Hours & AI Automation */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
          تنظیمات محیط کار، تمرکز و اتوماسیون
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-zinc-500 mb-1">تم ظاهری</label>
            <select
              value={state.settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="light">حالت روشن</option>
              <option value="dark">حالت تاریک</option>
              <option value="system">هماهنگ با سیستم</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">شروع ساعت کاری (۲۴ ساعته)</label>
            <input
              type="time"
              value={state.settings.workStartTime}
              onChange={(e) => updateSettings({ workStartTime: e.target.value })}
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">پایان ساعت کاری (۲۴ ساعته)</label>
            <input
              type="time"
              value={state.settings.workEndTime}
              onChange={(e) => updateSettings({ workEndTime: e.target.value })}
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">
              مدت پومودورو (دقیقه): {toPersianDigits(state.settings.pomodoroFocusMinutes)}
            </label>
            <input
              type="number"
              min={10}
              max={90}
              value={state.settings.pomodoroFocusMinutes}
              onChange={(e) => updateSettings({ pomodoroFocusMinutes: Number(e.target.value) })}
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">
              مدت استراحت (دقیقه): {toPersianDigits(state.settings.pomodoroBreakMinutes)}
            </label>
            <input
              type="number"
              min={3}
              max={30}
              value={state.settings.pomodoroBreakMinutes}
              onChange={(e) => updateSettings({ pomodoroBreakMinutes: Number(e.target.value) })}
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-500 mb-1">سطح اتوماسیون هوش مصنوعی</label>
            <select
              value={state.settings.aiAutomationLevel}
              onChange={(e) =>
                updateSettings({ aiAutomationLevel: e.target.value as AIAutomationLevel })
              }
              className="w-full min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="manual">دستی (فقط نمایش پیشنهاد)</option>
              <option value="confirm">نیاز به تأیید کاربر برای اعمال تغییرات</option>
              <option value="auto_low_risk">خودکار برای عملیات کم‌ریسک</option>
            </select>
          </div>
        </div>
      </div>

      {/* Supabase Cloud & Auth */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Cloud className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            همگام‌سازی ابری و احراز هویت Supabase
          </h3>
        </div>

        {isSupabaseConfigured ? (
          supabaseUserEmail ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs">
              <span>متصل با حساب: {supabaseUserEmail}</span>
              <button
                type="button"
                onClick={async () => {
                  await supabase?.auth.signOut();
                  setSupabaseUserEmail(null);
                }}
                className="text-rose-600 font-medium hover:underline"
              >
                خروج از حساب
              </button>
            </div>
          ) : (
            <form onSubmit={handleSupabaseAuth} className="space-y-3">
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={authMode === 'login' ? 'font-bold text-indigo-600' : 'text-zinc-500'}
                >
                  ورود
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={authMode === 'signup' ? 'font-bold text-indigo-600' : 'text-zinc-500'}
                >
                  ثبت‌نام
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('reset')}
                  className={authMode === 'reset' ? 'font-bold text-indigo-600' : 'text-zinc-500'}
                >
                  بازیابی رمز عبور
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="ایمیل"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
                {authMode !== 'reset' && (
                  <input
                    type="password"
                    required
                    placeholder="رمز عبور"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="min-h-[40px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                )}
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white"
              >
                {authMode === 'login'
                  ? 'ورود به حساب'
                  : authMode === 'signup'
                  ? 'ثبت‌نام'
                  : 'ارسال لینک بازیابی'}
              </button>
            </form>
          )
        ) : (
          <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs leading-6 text-zinc-600 dark:text-zinc-400">
            <p className="font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
              حالت ذخیره‌سازی محلی آفلاین فعال است
            </p>
            <p>
              همه داده‌های شما به‌صورت خودکار در حافظه مرورگر ذخیره می‌شوند. برای فعال‌سازی همگام‌سازی ابری بین دستگاه‌ها، متغیرهای{' '}
              <code className="px-1 rounded bg-zinc-200 dark:bg-zinc-800">VITE_SUPABASE_URL</code> و{' '}
              <code className="px-1 rounded bg-zinc-200 dark:bg-zinc-800">VITE_SUPABASE_ANON_KEY</code>{' '}
              را تنظیم کرده و فایل مهاجرت SQL موجود در مسیر{' '}
              <code className="px-1 rounded bg-zinc-200 dark:bg-zinc-800">
                supabase/migrations/001_initial_schema.sql
              </code>{' '}
              را در پروژه Supabase اجرا نمایید.
            </p>
          </div>
        )}

        {authMessage && (
          <p className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{authMessage}</span>
          </p>
        )}
      </div>

      {/* Backup & Reset */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            پشتیبان‌گیری و مدیریت داده‌ها
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            خروجی JSON کامل از همه ماژول‌ها یا بازیابی از فایل پشتیبان
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی پشتیبان</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>بازیابی فایل</span>
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
          <button
            type="button"
            onClick={resetToDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازنشانی داده‌های نمونه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
