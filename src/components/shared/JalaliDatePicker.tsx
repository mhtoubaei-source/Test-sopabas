import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronRight, ChevronLeft } from 'lucide-react';
import {
  PERSIAN_WEEKDAYS_SHORT,
  formatJalaliMonthYear,
  formatJalaliNumeric,
  getJalaliMonthGrid,
  getJalaliYearMonth,
  getTodayISO,
  jalaliToDate,
  shiftJalaliMonth,
  toPersianDigits,
} from '../../utils/jalali';

interface JalaliDatePickerProps {
  value?: string; // ISO YYYY-MM-DD
  onChange: (isoDate: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  value,
  onChange,
  label,
  placeholder = 'انتخاب تاریخ شمسی',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const anchor = getJalaliYearMonth(value || getTodayISO());
  const [viewYear, setViewYear] = useState(anchor.year);
  const [viewMonth, setViewMonth] = useState(anchor.month);

  useEffect(() => {
    if (value) {
      const ym = getJalaliYearMonth(value);
      setViewYear(ym.year);
      setViewMonth(ym.month);
    }
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const cells = getJalaliMonthGrid(viewYear, viewMonth);
  const headerDate = jalaliToDate(viewYear, viewMonth, 1);

  const goPrevMonth = () => {
    const shifted = shiftJalaliMonth(viewYear, viewMonth, -1);
    setViewYear(shifted.year);
    setViewMonth(shifted.month);
  };

  const goNextMonth = () => {
    const shifted = shiftJalaliMonth(viewYear, viewMonth, 1);
    setViewYear(shifted.year);
    setViewMonth(shifted.month);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
      >
        <span className="tabular-nums truncate">
          {value ? formatJalaliNumeric(value) : placeholder}
        </span>
        <CalendarIcon className="w-4 h-4 text-zinc-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-72 right-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="ماه قبل"
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {formatJalaliMonthYear(headerDate)}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="ماه بعد"
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {PERSIAN_WEEKDAYS_SHORT.map((d) => (
              <div key={d} className="text-[11px] font-medium text-zinc-400 py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const isSelected = value === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={`h-8 text-xs rounded-lg tabular-nums flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-semibold'
                      : cell.isToday
                      ? 'border border-indigo-500 text-indigo-600 dark:text-indigo-400 font-semibold'
                      : cell.inCurrentMonth
                      ? 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      : 'text-zinc-400 dark:text-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  {toPersianDigits(cell.jDay)}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
            <button
              type="button"
              onClick={() => {
                onChange(getTodayISO());
                setOpen(false);
              }}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline px-2 py-1"
            >
              انتخاب امروز
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 px-2 py-1"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
