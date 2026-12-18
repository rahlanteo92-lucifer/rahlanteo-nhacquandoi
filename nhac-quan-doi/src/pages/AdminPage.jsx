import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Play,
  Pause,
  Flag,
  Upload,
} from 'lucide-react';
import {
  saveSongToFirebase,
  deleteSongFromFirebase,
} from '../services/songsFirebaseService';
import {
  isCloudinaryAudioConfigured,
  uploadAudioToCloudinary,
} from '../services/cloudinaryAudioService';
import { songsData as defaultSongsData } from '../data/songs';

function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 210;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) {
    return Math.max(30, parts[0] * 60 + parts[1]);
  }
  return 210;
}

function formatSecondsToDuration(totalSec) {
  const safe = Math.max(1, Math.round(Number(totalSec) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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
    time: Number((index * step).toFixed(1)),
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

  // Upload MP3 lên Cloudinary
  const audioFileInputRef = useRef(null);
  const [uploadAudioPct, setUploadAudioPct] = useState(null);

  // Trình phát & bắt nhịp lời bài hát trực tiếp
  const audioPreviewRef = useRef(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const [stampedLyrics, setStampedLyrics] = useState([]);
  const [stampCursor, setStampCursor] = useState(0);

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

    const existingTimed = Array.isArray(activeSong.timedLyrics)
      ? activeSong.timedLyrics
      : [];
    setStampedLyrics(existingTimed);
    setStampCursor(0);
    setIsPreviewPlaying(false);
    setPreviewTime(0);
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current.currentTime = 0;
    }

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

  const lyricLinesForSync = useMemo(() => {
    return String(form.lyrics || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [form.lyrics]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Xử lý tải file MP3 lên Cloudinary
  const handleUploadAudioFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (
      !file.type.startsWith('audio/') &&
      !file.name.toLowerCase().endsWith('.mp3')
    ) {
      setStatusMessage({
        type: 'error',
        text: 'Vui lòng chọn tệp âm thanh hợp lệ (.mp3, .wav, .m4a, .ogg).',
      });
      return;
    }

    setUploadAudioPct(0);
    setStatusMessage(null);

    try {
      const uploaded = await uploadAudioToCloudinary(file, {
        songId: form.id || 'draft',
        onProgress: (pct) => setUploadAudioPct(pct),
      });

      const nextDuration =
        typeof uploaded.duration === 'number' && uploaded.duration > 0
          ? formatSecondsToDuration(uploaded.duration)
          : form.duration;

      setForm((prev) => ({
        ...prev,
        audioUrl: uploaded.url,
        duration: nextDuration,
      }));

      setStatusMessage({
        type: 'success',
        text: `Đã tải "${file.name}" lên Cloudinary thành công. Bấm "Lưu lên Firebase" để ghi đường dẫn vào Firestore.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Lỗi khi tải file âm thanh lên Cloudinary.',
      });
    } finally {
      setUploadAudioPct(null);
    }
  };

  const handleTogglePreviewAudio = () => {
    const audio = audioPreviewRef.current;
    if (!audio) return;
    if (isPreviewPlaying) {
      audio.pause();
      setIsPreviewPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPreviewPlaying(true))
        .catch(() => {
          setStatusMessage({
            type: 'error',
            text: 'Không thể phát tệp âm thanh. Hãy kiểm tra lại đường dẫn audioUrl.',
          });
        });
    }
  };

  const handleStampCurrentLine = () => {
    if (!lyricLinesForSync.length || stampCursor >= lyricLinesForSync.length) {
      return;
    }

    const currentSec = Number(
      (audioPreviewRef.current?.currentTime ?? previewTime ?? 0).toFixed(1)
    );
    const lineText = lyricLinesForSync[stampCursor];

    setStampedLyrics((prev) => {
      const base = lyricLinesForSync.map((text, idx) => ({
        time:
          prev[idx]?.time !== undefined
            ? Number(prev[idx].time)
            : Number((idx * 3.5).toFixed(1)),
        text,
      }));
      base[stampCursor] = { time: currentSec, text: lineText };
      return base;
    });

    setStampCursor((prev) => Math.min(lyricLinesForSync.length, prev + 1));
  };

  const handleResetStamps = () => {
    setStampedLyrics([]);
    setStampCursor(0);
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current.currentTime = 0;
    }
    setIsPreviewPlaying(false);
    setPreviewTime(0);
  };

  // Phím tắt Space để bắt nhịp nhanh khi đang phát nhạc thử
  useEffect(() => {
    if (!isPreviewPlaying || !lyricLinesForSync.length) return;

    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleStampCurrentLine();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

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
      audioUrl: '',
    });
    setStampedLyrics([]);
    setStampCursor(0);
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
    setStampedLyrics(
      Array.isArray(original.timedLyrics) ? original.timedLyrics : []
    );
    setStampCursor(0);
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
        setStampedLyrics([]);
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

    const hasValidStamps =
      Array.isArray(stampedLyrics) &&
      stampedLyrics.length === lyricLinesForSync.length &&
      stampedLyrics.length > 0;

    const nextTimedLyrics = hasValidStamps
      ? stampedLyrics.map((item, idx) => ({
          time: Number(item.time) || 0,
          text: lyricLinesForSync[idx],
        }))
      : lyricsChanged ||
        !Array.isArray(existing?.timedLyrics) ||
        existing.timedLyrics.length === 0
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
        text: `Đã lưu "${cleanTitle}" (ID: ${cleanId}) kèm ${nextTimedLyrics.length} mốc lời Karaoke lên Cloud Firestore.`,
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
  const isBusy = isSaving || isDeleting || uploadAudioPct !== null;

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
            Tải file MP3 lên Cloudinary, cập nhật mã Karaoke YouTube và khớp mốc lời ca theo nhạc.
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

      {/* Thông báo trạng thái lưu / xóa / upload */}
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
                  Mã tài liệu Firestore:{' '}
                  <strong className="text-stone-700">{form.id || '—'}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSong && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleDeleteSong}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-300 disabled:opacity-50 text-red-700 text-xs font-bold transition cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>{isDeleting ? 'Đang xóa...' : 'Xóa bài'}</span>
                </button>
              )}

              <button
                type="button"
                disabled={isBusy}
                onClick={handleRestoreDefaultSong}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-50 text-stone-700 text-xs font-semibold transition cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Nạp dữ liệu gốc</span>
              </button>

              <button
                type="submit"
                disabled={isBusy}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          {/* Tải file âm thanh MP3 lên Cloudinary */}
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-green-950">
                <Music size={15} className="text-red-700" />
                <span>Âm thanh Cloudinary (`audioUrl`)</span>
              </label>

              <input
                ref={audioFileInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/*"
                onChange={handleUploadAudioFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={
                  uploadAudioPct !== null || !isCloudinaryAudioConfigured()
                }
                onClick={() => audioFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-950 hover:bg-green-900 disabled:opacity-50 text-amber-300 text-xs font-bold transition cursor-pointer"
              >
                <Upload size={13} />
                <span>
                  {uploadAudioPct !== null
                    ? `Đang tải ${uploadAudioPct}%`
                    : 'Tải MP3 lên Cloudinary'}
                </span>
              </button>
            </div>

            {!isCloudinaryAudioConfigured() && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                Chưa cấu hình <code>VITE_CLOUDINARY_CLOUD_NAME</code> hoặc{' '}
                <code>VITE_CLOUDINARY_AUDIO_PRESET</code> trong tệp <code>.env</code>.
              </p>
            )}

            {uploadAudioPct !== null && (
              <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                <div
                  className="h-full bg-red-700 transition-all duration-150"
                  style={{ width: `${uploadAudioPct}%` }}
                />
              </div>
            )}

            <input
              type="text"
              value={form.audioUrl}
              onChange={(e) => handleFieldChange('audioUrl', e.target.value)}
              placeholder="https://res.cloudinary.com/.../video/upload/...mp3"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-green-900"
            />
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
                ID chuẩn sẽ lưu:{' '}
                <strong className="text-green-950">{previewYoutubeId}</strong>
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

          {/* Công cụ bắt nhịp lời bài hát trực tiếp theo nhạc */}
          {form.audioUrl && lyricLinesForSync.length > 0 && (
            <div className="rounded-2xl bg-green-950 text-amber-50 border border-amber-400/35 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-amber-300">
                    Căn khớp mốc thời gian từng câu hát ({previewTime.toFixed(1)}s)
                  </p>
                  <p className="text-[11px] text-green-100/80">
                    Bấm <strong>Phát nhạc</strong>, sau đó bấm <strong>“Khớp câu này”</strong> (hoặc phím <strong>Space</strong>) đúng lúc ca sĩ bắt đầu hát từng câu.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePreviewAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-green-950 text-xs font-bold cursor-pointer"
                  >
                    {isPreviewPlaying ? <Pause size={14} /> : <Play size={14} />}
                    <span>{isPreviewPlaying ? 'Tạm dừng' : 'Phát nhạc'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetStamps}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Làm lại</span>
                  </button>
                </div>
              </div>

              <audio
                ref={audioPreviewRef}
                src={form.audioUrl}
                onTimeUpdate={(e) => setPreviewTime(e.currentTarget.currentTime)}
                onEnded={() => setIsPreviewPlaying(false)}
              />

              <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {stampCursor < lyricLinesForSync.length
                      ? `Câu sắp khớp (${stampCursor + 1}/${lyricLinesForSync.length}):`
                      : 'Đã khớp xong toàn bộ lời bài hát!'}
                  </span>
                  <p className="text-sm font-bold text-white truncate mt-0.5">
                    {stampCursor < lyricLinesForSync.length
                      ? lyricLinesForSync[stampCursor]
                      : 'Bấm "Lưu lên Firebase" ở phía trên để lưu mốc thời gian.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={stampCursor >= lyricLinesForSync.length}
                  onClick={handleStampCurrentLine}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-40 text-amber-200 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Flag size={14} />
                  <span>Khớp câu này ({previewTime.toFixed(1)}s)</span>
                </button>
              </div>

              {stampedLyrics.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1 text-xs">
                  {lyricLinesForSync.map((line, idx) => (
                    <div
                      key={idx}
                      onClick={() => setStampCursor(idx)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition ${
                        idx === stampCursor
                          ? 'bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30'
                          : 'bg-white/5 text-stone-200 hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {line}
                      </span>
                      <span className="font-mono text-amber-300 shrink-0">
                        {stampedLyrics[idx]?.time !== undefined
                          ? `${Number(stampedLyrics[idx].time).toFixed(1)}s`
                          : '--'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}