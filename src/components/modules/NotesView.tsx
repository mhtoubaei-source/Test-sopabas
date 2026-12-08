import React, { useState, useMemo } from 'react';
import { Plus, Search, Pin, Trash2, Paperclip, Eye, Edit3 } from 'lucide-react';
import { useNexus } from '../../store/NexusContext';
import { formatJalaliNumeric, toPersianDigits } from '../../utils/jalali';
import { SafeMarkdown } from '../shared/SafeMarkdown';

export const NotesView: React.FC = () => {
  const { state, addNote, updateNote, deleteNote, addAttachment, deleteAttachment } = useNexus();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedNoteId, setSelectedNoteId] = useState(state.notes[0]?.id || '');
  const [previewMode, setPreviewMode] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(state.notes.map((n) => n.category).filter(Boolean))),
    [state.notes]
  );

  const filteredNotes = useMemo(() => {
    return state.notes
      .filter((n) => {
        if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [state.notes, search, categoryFilter]);

  const activeNote =
    state.notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null;

  const handleCreateNote = () => {
    const created = addNote({
      title: 'یادداشت جدید بدون عنوان',
      content: '# عنوان یادداشت\n\nنکات خود را اینجا بنویسید...',
      category: 'عمومی',
      tags: [],
      isPinned: false,
    });
    setSelectedNoteId(created.id);
    setPreviewMode(false);
  };

  const handleFileUpload = (noteId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addAttachment({
        entityType: 'note',
        entityId: noteId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const noteAttachments = activeNote
    ? state.attachments.filter((a) => a.entityType === 'note' && a.entityId === activeNote.id)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            یادداشت‌ها و پایگاه دانش
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            ویرایشگر مارک‌داون فارسی، برچسب‌گذاری و اتصال یادداشت‌ها به پروژه‌ها، دروس و وظایف
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNote}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>یادداشت جدید</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Notes List */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در یادداشت‌ها..."
              className="w-full min-h-[38px] pr-9 pl-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          >
            <option value="all">همه دسته‌بندی‌ها</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[500px] overflow-y-auto">
            {filteredNotes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNoteId(n.id)}
                className={`w-full text-right py-3 px-2 rounded-lg transition-colors ${
                  activeNote?.id === n.id
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {n.title}
                  </p>
                  {n.isPinned && <Pin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                </div>
                <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                  {n.category} · {formatJalaliNumeric(n.updatedAt.slice(0, 10))}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Editor / Preview */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          {activeNote ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  className="flex-1 min-w-[200px] text-base font-bold bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewMode((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    {previewMode ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{previewMode ? 'ویرایش' : 'پیش‌نمایش'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNote(activeNote.id, { isPinned: !activeNote.isPinned })}
                    className={`p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 ${
                      activeNote.isPinned ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40' : 'text-zinc-500'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(activeNote.id)}
                    className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Metadata Linking */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  value={activeNote.category}
                  onChange={(e) => updateNote(activeNote.id, { category: e.target.value })}
                  placeholder="دسته‌بندی"
                  className="px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                />
                <select
                  value={activeNote.projectId || ''}
                  onChange={(e) => updateNote(activeNote.id, { projectId: e.target.value || undefined })}
                  className="px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                >
                  <option value="">پروژه مرتبط...</option>
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={activeNote.courseId || ''}
                  onChange={(e) => updateNote(activeNote.id, { courseId: e.target.value || undefined })}
                  className="px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                >
                  <option value="">درس مرتبط...</option>
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={activeNote.taskId || ''}
                  onChange={(e) => updateNote(activeNote.id, { taskId: e.target.value || undefined })}
                  className="px-3 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                >
                  <option value="">وظیفه مرتبط...</option>
                  {state.tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              {previewMode ? (
                <div className="min-h-[280px] p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
                  <SafeMarkdown content={activeNote.content} />
                </div>
              ) : (
                <textarea
                  rows={12}
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  className="w-full p-4 text-sm leading-7 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}

              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>پیوست فایل به یادداشت ({toPersianDigits(noteAttachments.length)})</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => handleFileUpload(activeNote.id, e)}
                  />
                </label>
                <span className="text-[11px] text-zinc-400 tabular-nums">
                  آخرین ویرایش: {formatJalaliNumeric(activeNote.updatedAt.slice(0, 10))}
                </span>
              </div>

              {noteAttachments.length > 0 && (
                <div className="space-y-1">
                  {noteAttachments.map((att) => (
                    <div key={att.id} className="flex items-center justify-between text-xs text-zinc-600">
                      <a href={att.dataUrl} download={att.fileName} className="hover:underline truncate">
                        {att.fileName}
                      </a>
                      <button
                        type="button"
                        onClick={() => deleteAttachment(att.id)}
                        className="text-rose-500 text-[11px]"
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-zinc-500 py-16 text-center">
              یک یادداشت را انتخاب کنید یا یادداشت جدید بسازید.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
