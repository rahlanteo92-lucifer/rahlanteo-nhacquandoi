import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Tv,
  Music,
  FileText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  saveSongToFirebase,
  deleteSongFromFirebase,
} from '../services/songsFirebaseService';
import { songsData as defaultSongsData } from '../data/songs';

function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 210;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) {
    return Math.max(30, parts[0] * 60 + parts[1]);
  }
  return 210;
}

function rebuildTimedLyricsFromText(lyricsText, durationStr) {
  if (!lyricsText || typeof lyricsText !== 'string') return [];
  const lines = lyricsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const totalSec = parseDurationToSeconds(durationStr);
  const step = totalSec / lines.length;
  return lines.map((text, index) => ({
    time: Math.round(index * step),
    text,
  }));
}

function extractYoutubeId(input) {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || trimmed;
}

const EMPTY_FORM = {
  id: '',
  title: '',
  artist: '',
  category: 'Hành khúc',
  duration: '03:30',
  cover: '/vn-15.png',
  audioUrl: '',
  youtubeId: '',
  year: '',
  history: '',
  meaning: '',
  lyrics: '',
};

export default function AdminPage({
  songs = [],
  dataSource = 'local',
  onSaved,
  onBack,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(() =>
    songs[0]?.id ? String(songs[0].id) : ''
  );
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: string }

  const activeSong = useMemo(
    () => songs.find((s) => String(s.id) === String(selectedId)) || null,
    [songs, selectedId]
  );

  useEffect(() => {
    if (!selectedId && songs.length > 0) {
      setSelectedId(String(songs[0].id));
    }
  }, [songs, selectedId]);

  useEffect(() => {
    if (!activeSong) return;
    setForm({
      id: String(activeSong.id ?? ''),
      title: activeSong.title || '',
      artist: activeSong.artist || '',
      category: activeSong.category || 'Hành khúc',
      duration: activeSong.duration || '03:30',
      cover: activeSong.cover || '/vn-15.png',
      audioUrl: activeSong.audioUrl || '',
      youtubeId: activeSong.youtubeId || '',
      year: activeSong.year ? String(activeSong.year) : '',
      history: activeSong.history || '',
      meaning: activeSong.meaning || '',
      lyrics: activeSong.lyrics || '',
    });
    setStatusMessage(null);
  }, [activeSong]);

  const filteredSongs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) =>
        String(s.title || '').toLowerCase().includes(q) ||
        String(s.artist || '').toLowerCase().includes(q) ||
        String(s.id || '').toLowerCase().includes(q)
    );
  }, [songs, searchTerm]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateNewDraft = () => {
    const maxNum = songs.reduce((max, item) => {
      const n = Number(item.id);
      return !Number.isNaN(n) && n > max ? n : max;
    }, 15);
    const nextId = String(maxNum + 1);
    setSelectedId(nextId);
    setForm({
      ...EMPTY_FORM,
      id: nextId,
      title: '',
      audioUrl: `/audio/bai-hat-${nextId}.mp3`,
    });
    setStatusMessage(null);
  };

  const handleRestoreDefaultSong = () => {
    const original = defaultSongsData.find(
      (item) => String(item.id) === String(form.id)
    );
    if (!original) {
      setStatusMessage({
        type: 'error',
        text: 'Không tìm thấy dữ liệu gốc mặc định cho ID này.',
      });
      return;
    }
    setForm({
      id: String(original.id),
      title: original.title || '',
      artist: original.artist || '',
      category: original.category || 'Hành khúc',
      duration: original.duration || '03:30',
      cover: original.cover || '/vn-15.png',
      audioUrl: original.audioUrl || '',
      youtubeId: original.youtubeId || '',
      year: original.year ? String(original.year) : '',
      history: original.history || '',
      meaning: original.meaning || '',
      lyrics: original.lyrics || '',
    });
    setStatusMessage({
      type: 'success',
      text: `Đã nạp lại dữ liệu gốc của "${original.title}" vào biểu mẫu (bấm Lưu lên Firebase để ghi đè).`,
    });
  };

  const handleDeleteSong = async () => {
    const targetId = String(form.id || activeSong?.id || '').trim();
    if (!targetId) {
      setStatusMessage({
        type: 'error',
        text: 'Chưa chọn bài hát hợp lệ để xóa.',
      });
      return;
    }

    const targetTitle = form.title || activeSong?.title || `ID #${targetId}`;
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa bài hát "${targetTitle}" (ID: ${targetId}) khỏi Cloud Firestore không?`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    setStatusMessage(null);
    try {
      await deleteSongFromFirebase(targetId);

      const remaining = songs.filter((item) => String(item.id) !== targetId);
      const nextSelected = remaining[0]?.id ? String(remaining[0].id) : '';
      setSelectedId(nextSelected);
      if (!nextSelected) {
        setForm(EMPTY_FORM);
      }

      setStatusMessage({
        type: 'success',
        text: `Đã xóa "${targetTitle}" (ID: ${targetId}) và đồng bộ lại danh sách từ Firestore.`,
      });

      if (typeof onSaved === 'function') {
        await onSaved(targetId);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Lỗi khi xóa bài hát trên Firebase.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanId = String(form.id || '').trim();
    const cleanTitle = String(form.title || '').trim();

    if (!cleanId || !cleanTitle) {
      setStatusMessage({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ Mã số (ID) và Tên bài hát.',
      });
      return;
    }

    const existing = songs.find((s) => String(s.id) === cleanId);
    const cleanYoutubeId = extractYoutubeId(form.youtubeId);
    const parsedYear = form.year ? Number.parseInt(form.year, 10) : '';

    const lyricsChanged =
      !existing ||
      String(existing.lyrics || '') !== String(form.lyrics || '') ||
      String(existing.duration || '') !== String(form.duration || '');

    const nextTimedLyrics =
      lyricsChanged || !Array.isArray(existing?.timedLyrics) || existing.timedLyrics.length === 0
        ? rebuildTimedLyricsFromText(form.lyrics, form.duration)
        : existing.timedLyrics;

    const payload = {
      ...(existing || {}),
      id: cleanId,
      title: cleanTitle,
      artist: form.artist.trim(),
      category: form.category.trim() || 'Hành khúc',
      duration: form.duration.trim() || '03:30',
      cover: form.cover.trim() || '/vn-15.png',
      audioUrl: form.audioUrl.trim(),
      youtubeId: cleanYoutubeId,
      year: Number.isNaN(parsedYear) ? '' : parsedYear,
      history: form.history,
      meaning: form.meaning,
      lyrics: form.lyrics,
      timedLyrics: nextTimedLyrics,
    };

    setIsSaving(true);
    setStatusMessage(null);
    try {
      await saveSongToFirebase(payload);
      setSelectedId(cleanId);
      setStatusMessage({
        type: 'success',
        text: `Đã lưu "${cleanTitle}" (ID: ${cleanId}) lên Cloud Firestore thành công.`,
      });
      if (typeof onSaved === 'function') {
        await onSaved(cleanId);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Lỗi khi lưu dữ liệu lên Firebase.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewYoutubeId = extractYoutubeId(form.youtubeId);

  return (
    <section className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Header khu vực quản trị */}
      <div className="rounded-3xl bg-green-950 border border-amber-400/35 p-5 sm:p-7 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-700/90 text-amber-200 text-xs font-bold">
            <span>Quản trị dữ liệu Kho Nhạc Quân Đội</span>
            <span>•</span>
            <span>Nguồn: {dataSource}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-amber-300">
            Biên tập &amp; Đồng bộ Firebase Firestore
          </h1>
          <p className="text-xs sm:text-sm text-green-100/80">
            Cập nhật mã Karaoke YouTube, lời ca, hoàn cảnh sáng tác và ý nghĩa từng bài trực tiếp lên cơ sở dữ liệu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCreateNewDraft}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-green-950 text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Thêm bài mới</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Về trang nghe nhạc</span>
          </button>
        </div>
      </div>

      {/* Thông báo trạng thái lưu / xóa */}
      {statusMessage && (
        <div
          className={`rounded-2xl px-4 py-3.5 border flex items-start gap-3 text-xs sm:text-sm font-medium ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : 'bg-red-50 border-red-400 text-red-950'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 size={18} className="text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={18} className="text-red-700 shrink-0 mt-0.5" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột trái: Danh sách bài hát */}
        <aside className="lg:col-span-4 bg-white rounded-3xl border border-stone-200 p-4 shadow-xs space-y-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên bài, tác giả hoặc ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-green-900"
            />
          </div>

          <div className="max-h-[65vh] overflow-y-auto space-y-1.5 pr-1">
            {filteredSongs.map((item) => {
              const isSelected = String(item.id) === String(form.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(String(item.id))}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-green-950 border-amber-400 text-amber-300 shadow-xs'
                      : 'bg-stone-50/70 hover:bg-stone-100 border-stone-200/70 text-stone-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold truncate">
                      <span className="mr-1.5 opacity-75">#{item.id}</span>
                      {item.title}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-green-100/75' : 'text-stone-500'
                      }`}
                    >
                      {item.artist || 'Chưa rõ tác giả'}
                    </p>
                  </div>
                  {item.youtubeId && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        isSelected
                          ? 'bg-amber-400 text-green-950'
                          : 'bg-green-900/10 text-green-900'
                      }`}
                    >
                      YT
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Cột phải: Biểu mẫu chỉnh sửa chi tiết */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white rounded-3xl border border-stone-200 p-5 sm:p-7 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-green-950 text-amber-300 flex items-center justify-center">
                <Music size={18} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-green-950">
                  {form.title ? `Chỉnh sửa: ${form.title}` : 'Thông tin bài hát'}
                </h2>
                <p className="text-xs text-stone-500">
                  Mã tài liệu Firestore: <strong className="text-stone-700">{form.id || '—'}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSong && (
                <button
                  type="button"
                  disabled={isSaving || isDeleting}
                  onClick={handleDeleteSong}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-300 disabled:opacity-50 text-red-700 text-xs font-bold transition cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>{isDeleting ? 'Đang xóa...' : 'Xóa bài'}</span>
                </button>
              )}

              <button
                type="button"
                disabled={isSaving || isDeleting}
                onClick={handleRestoreDefaultSong}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-50 text-stone-700 text-xs font-semibold transition cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Nạp dữ liệu gốc</span>
              </button>

              <button
                type="submit"
                disabled={isSaving || isDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-amber-200 text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
              >
                <Save size={16} />
                <span>{isSaving ? 'Đang lưu...' : 'Lưu lên Firebase'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Mã ID bài hát
              </label>
              <input
                type="text"
                value={form.id}
                onChange={(e) => handleFieldChange('id', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Năm sáng tác
              </label>
              <input
                type="text"
                value={form.year}
                onChange={(e) => handleFieldChange('year', e.target.value)}
                placeholder="VD: 1944"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Thời lượng (mm:ss)
              </label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => handleFieldChange('duration', e.target.value)}
                placeholder="03:45"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Tên bài hát
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Tác giả / Nhạc &amp; lời
              </label>
              <input
                type="text"
                value={form.artist}
                onChange={(e) => handleFieldChange('artist', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Thể loại
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Đường dẫn file MP3 (`audioUrl`)
              </label>
              <input
                type="text"
                value={form.audioUrl}
                onChange={(e) => handleFieldChange('audioUrl', e.target.value)}
                placeholder="/audio/quoc-ca.mp3"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Ảnh bìa (`cover`)
              </label>
              <input
                type="text"
                value={form.cover}
                onChange={(e) => handleFieldChange('cover', e.target.value)}
                placeholder="/vn-15.png"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          {/* Mã / link YouTube Karaoke */}
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-green-950">
              <Tv size={15} className="text-red-700" />
              <span>Mã hoặc liên kết YouTube Karaoke (`youtubeId`)</span>
            </label>
            <input
              type="text"
              value={form.youtubeId}
              onChange={(e) => handleFieldChange('youtubeId', e.target.value)}
              placeholder="VD: FFBkqg62vdo hoặc https://www.youtube.com/watch?v=FFBkqg62vdo"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-green-900"
            />
            {previewYoutubeId && (
              <p className="text-[11px] text-stone-600">
                ID chuẩn sẽ lưu: <strong className="text-green-950">{previewYoutubeId}</strong>
              </p>
            )}
          </div>

          {/* Hoàn cảnh sáng tác & Ý nghĩa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-stone-700 mb-1">
                <Sparkles size={14} className="text-amber-600" />
                <span>Hoàn cảnh sáng tác</span>
              </label>
              <textarea
                rows={4}
                value={form.history}
                onChange={(e) => handleFieldChange('history', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-stone-700 mb-1">
                <Sparkles size={14} className="text-red-700" />
                <span>Ý nghĩa bài hát</span>
              </label>
              <textarea
                rows={4}
                value={form.meaning}
                onChange={(e) => handleFieldChange('meaning', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          {/* Lời bài hát */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-stone-700 mb-1">
              <FileText size={14} className="text-green-900" />
              <span>Lời bài hát (mỗi dòng một câu để hỗ trợ Karaoke chữ)</span>
            </label>
            <textarea
              rows={9}
              value={form.lyrics}
              onChange={(e) => handleFieldChange('lyrics', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm leading-relaxed focus:outline-none focus:border-green-900"
            />
          </div>
        </form>
      </div>
    </section>
  );
}