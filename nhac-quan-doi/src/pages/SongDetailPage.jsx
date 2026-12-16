import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  BookOpen,
  FileText,
  Calendar,
  User,
  Tag,
  Clock,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  Music,
  Sparkles,
  Tv,
  StepBack,
  StepForward,
  RotateCcw,
  Radio,
} from 'lucide-react';

const CUSTOM_YT_STORAGE_KEY = 'kho_nhac_quan_doi_custom_youtube_ids';

function extractYoutubeId(input) {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return '';
}

function readCustomYoutubeMap() {
  try {
    const raw = window.localStorage.getItem(CUSTOM_YT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCustomYoutubeId(songId, videoId) {
  if (!songId) return;
  try {
    const current = readCustomYoutubeMap();
    const next = { ...current };
    if (videoId) {
      next[String(songId)] = videoId;
    } else {
      delete next[String(songId)];
    }
    window.localStorage.setItem(CUSTOM_YT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua nếu môi trường chặn localStorage
  }
}

function parseDurationToSeconds(durationStr, fallbackLinesCount = 20) {
  if (typeof durationStr === 'string' && durationStr.includes(':')) {
    const parts = durationStr.split(':').map(Number);
    if (parts.length === 2 && !parts.some(Number.isNaN)) {
      const total = parts[0] * 60 + parts[1];
      if (total > 0) return total;
    }
  }
  return Math.max(60, fallbackLinesCount * 4);
}

function formatSeconds(sec) {
  const safe = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SongDetailPage({
  song,
  isCurrentSong = false,
  isPlaying = false,
  currentTime = 0,
  onTogglePlay,
  onPauseAudio,
  onBack,
}) {
  const [copied, setCopied] = useState(false);
  const [fontSizeIndex, setFontSizeIndex] = useState(1); // 0: nhỏ, 1: vừa, 2: lớn

  // Chế độ Karaoke lời chữ khớp nhạc
  const [karaokeMode, setKaraokeMode] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [lineProgress, setLineProgress] = useState(0); // 0..100% trong câu hiện tại
  const [autoAdvanceLine, setAutoAdvanceLine] = useState(false);
  const [secondsPerLine, setSecondsPerLine] = useState(3.5);
  const [syncWithAudio, setSyncWithAudio] = useState(true);
  const activeLineRef = useRef(null);

  // Chế độ Karaoke YouTube + lưu localStorage theo từng bài
  const [youtubeKaraokeOpen, setYoutubeKaraokeOpen] = useState(false);
  const [customYoutubeInput, setCustomYoutubeInput] = useState('');
  const [activeYoutubeId, setActiveYoutubeId] = useState('');
  const [hasSavedCustomYoutube, setHasSavedCustomYoutube] = useState(false);
  const [youtubeNotice, setYoutubeNotice] = useState('');

  const lyricLines = useMemo(() => {
    if (!song?.lyrics) return [];
    return song.lyrics
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [song?.lyrics]);

  // Xây dựng danh sách dòng có mốc thời gian khớp nhạc
  const syncedLines = useMemo(() => {
    const totalSec = parseDurationToSeconds(song?.duration, lyricLines.length);

    if (Array.isArray(song?.timedLyrics) && song.timedLyrics.length > 0) {
      const normalized = song.timedLyrics
        .map((item, idx) => ({
          time: Math.max(0, Number(item?.time) || 0),
          text: String(item?.text ?? lyricLines[idx] ?? '').trim(),
        }))
        .filter((item) => item.text.length > 0);

      if (normalized.length > 0) {
        return normalized.map((item, idx) => {
          const nextTime =
            idx < normalized.length - 1
              ? Math.max(item.time + 0.5, normalized[idx + 1].time)
              : Math.max(item.time + 3, totalSec);
          return {
            ...item,
            endTime: nextTime,
          };
        });
      }
    }

    if (!lyricLines.length) return [];

    // Dành khoảng 4% thời lượng đầu cho dạo nhạc mở đầu nếu bài dài >= 60s
    const introOffset = totalSec >= 60 ? Math.min(4, Math.round(totalSec * 0.03)) : 0;
    const usableDuration = Math.max(lyricLines.length * 1.5, totalSec - introOffset);
    const step = usableDuration / lyricLines.length;

    return lyricLines.map((text, idx) => {
      const startTime = Number((introOffset + idx * step).toFixed(2));
      const endTime =
        idx < lyricLines.length - 1
          ? Number((introOffset + (idx + 1) * step).toFixed(2))
          : Number(totalSec.toFixed(2));
      return {
        time: startTime,
        endTime: Math.max(startTime + 0.5, endTime),
        text,
      };
    });
  }, [song?.timedLyrics, song?.duration, lyricLines]);

  const displayLines = useMemo(() => {
    if (syncedLines.length > 0) {
      return syncedLines.map((item) => item.text);
    }
    return lyricLines;
  }, [syncedLines, lyricLines]);

  useEffect(() => {
    setActiveLineIndex(0);
    setLineProgress(0);
    setAutoAdvanceLine(false);
    setSyncWithAudio(true);
    setYoutubeKaraokeOpen(false);
    setCustomYoutubeInput('');
    setYoutubeNotice('');

    const defaultId = extractYoutubeId(song?.youtubeId || song?.youtubeUrl || '');
    const customMap = readCustomYoutubeMap();
    const savedId = song?.id ? extractYoutubeId(customMap[String(song.id)] || '') : '';

    if (savedId) {
      setActiveYoutubeId(savedId);
      setHasSavedCustomYoutube(true);
    } else {
      setActiveYoutubeId(defaultId);
      setHasSavedCustomYoutube(false);
    }
  }, [song?.id, song?.youtubeId, song?.youtubeUrl]);

  // Khớp dòng Karaoke theo thời gian thực của nhạc đang phát
  useEffect(() => {
    if (!karaokeMode || !syncWithAudio || !syncedLines.length) {
      return;
    }

    if (!isCurrentSong) {
      setLineProgress(0);
      return;
    }

    const safeTime = Math.max(0, Number(currentTime) || 0);
    let matchedIndex = 0;

    for (let i = 0; i < syncedLines.length; i += 1) {
      if (safeTime >= syncedLines[i].time) {
        matchedIndex = i;
      } else {
        break;
      }
    }

    const currentEntry = syncedLines[matchedIndex];
    const span = Math.max(0.5, (currentEntry?.endTime ?? currentEntry.time + 3) - currentEntry.time);
    const pct = Math.min(100, Math.max(0, ((safeTime - currentEntry.time) / span) * 100));

    setActiveLineIndex(matchedIndex);
    setLineProgress(pct);
  }, [karaokeMode, syncWithAudio, isCurrentSong, currentTime, syncedLines]);

  // Tự động cuộn dòng Karaoke đang hát vào giữa khung nhìn
  useEffect(() => {
    if (karaokeMode && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIndex, karaokeMode]);

  // Tự động chuyển dòng khi bật AutoAdvance thủ công
  useEffect(() => {
    if (!karaokeMode || !autoAdvanceLine || displayLines.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveLineIndex((prev) => {
        if (prev >= displayLines.length - 1) {
          setAutoAdvanceLine(false);
          return prev;
        }
        return prev + 1;
      });
      setLineProgress(0);
    }, Math.max(1000, Math.round(secondsPerLine * 1000)));

    return () => window.clearInterval(timer);
  }, [karaokeMode, autoAdvanceLine, secondsPerLine, displayLines.length]);

  // Hỗ trợ phím mũi tên Lên/Xuống để nhảy dòng karaoke nhanh
  useEffect(() => {
    if (!karaokeMode || !displayLines.length) return;

    const onKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSyncWithAudio(false);
        setAutoAdvanceLine(false);
        setLineProgress(0);
        setActiveLineIndex((prev) => Math.min(displayLines.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSyncWithAudio(false);
        setAutoAdvanceLine(false);
        setLineProgress(0);
        setActiveLineIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [karaokeMode, displayLines.length]);

  const fontSizeClasses = karaokeMode
    ? [
        'text-lg leading-9',
        'text-xl sm:text-2xl leading-10',
        'text-2xl sm:text-3xl leading-[3rem]',
      ]
    : [
        'text-sm leading-7',
        'text-base leading-8',
        'text-lg leading-9',
      ];

  if (!song) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center shadow-sm">
          <div className="w-14 h-14 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
            <Music size={28} />
          </div>
          <p className="text-stone-700 font-semibold text-lg mb-2">
            Không tìm thấy thông tin bài hát
          </p>
          <p className="text-stone-500 text-sm mb-6">
            Tác phẩm bạn tìm kiếm có thể đã bị di chuyển hoặc chưa được cập nhật.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-900 text-amber-300 text-sm font-semibold hover:bg-green-800 transition shadow-xs"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách
          </button>
        </div>
      </section>
    );
  }

  const activePlaying = isCurrentSong && isPlaying;
  const defaultSongYoutubeId = extractYoutubeId(
    song?.youtubeId || song?.youtubeUrl || ''
  );
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    song?.karaokeQuery || `${song.title} karaoke beat`
  )}`;

  const handleCopyLyrics = async () => {
    if (!song.lyrics) return;
    const content = `${song.title.toUpperCase()}\nTác giả: ${song.artist}\n\n${song.lyrics}`;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const handleToggleKaraoke = () => {
    setKaraokeMode((prev) => {
      const next = !prev;
      if (next) {
        setYoutubeKaraokeOpen(false);
        setSyncWithAudio(true);
        setAutoAdvanceLine(false);
        if (!isCurrentSong && onTogglePlay) {
          onTogglePlay(song);
        }
      } else {
        setAutoAdvanceLine(false);
      }
      return next;
    });
  };

  const handleToggleYoutubeKaraoke = () => {
    setYoutubeKaraokeOpen((prev) => {
      const next = !prev;
      if (next) {
        setKaraokeMode(false);
        setAutoAdvanceLine(false);
        if (activePlaying && onPauseAudio) {
          onPauseAudio();
        }
      }
      return next;
    });
  };

  const handleSaveCustomYoutube = (e) => {
    e.preventDefault();
    const parsedId = extractYoutubeId(customYoutubeInput);
    if (!parsedId) {
      setYoutubeNotice(
        'Link hoặc ID YouTube không hợp lệ. Vui lòng nhập link youtube.com, youtu.be hoặc mã video 11 ký tự.'
      );
      return;
    }

    writeCustomYoutubeId(song.id, parsedId);
    setActiveYoutubeId(parsedId);
    setHasSavedCustomYoutube(true);
    setCustomYoutubeInput('');
    setYoutubeNotice(`Đã lưu video Karaoke (${parsedId}) cho bài "${song.title}".`);
    if (activePlaying && onPauseAudio) {
      onPauseAudio();
    }
  };

  const handleResetDefaultYoutube = () => {
    writeCustomYoutubeId(song.id, '');
    setActiveYoutubeId(defaultSongYoutubeId);
    setHasSavedCustomYoutube(false);
    setCustomYoutubeInput('');
    setYoutubeNotice(
      defaultSongYoutubeId
        ? 'Đã khôi phục video Karaoke mặc định từ danh sách bài hát.'
        : 'Đã xóa link tùy chỉnh của bài hát này.'
    );
  };

  const activeTimedInfo = syncedLines[activeLineIndex] || null;

  return (
    <section className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Thanh điều hướng trên cùng */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-green-950 hover:border-green-800 hover:bg-green-950 hover:text-amber-300 transition shadow-2xs cursor-pointer"
        >
          <ArrowLeft
            size={17}
            className="transition-transform group-hover:-translate-x-0.5"
          />
          Danh sách 15 bài hát quy định
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleYoutubeKaraoke}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-xs cursor-pointer ${
              youtubeKaraokeOpen
                ? 'bg-red-700 text-amber-200 ring-2 ring-amber-400/70'
                : 'bg-green-950 text-amber-300 hover:bg-green-900 border border-amber-400/25'
            }`}
          >
            <Tv size={16} />
            <span>
              {youtubeKaraokeOpen ? 'Đóng YouTube Karaoke' : 'Karaoke YouTube'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleKaraoke}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-xs cursor-pointer ${
              karaokeMode
                ? 'bg-amber-400 text-green-950 ring-2 ring-red-700/60'
                : 'bg-green-900 text-amber-200 hover:bg-green-800'
            }`}
          >
            <Tv size={16} />
            <span>{karaokeMode ? 'Đang bật Karaoke chữ' : 'Karaoke chữ'}</span>
          </button>

          <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <Sparkles size={14} className="text-amber-600" />
            Tư liệu sinh hoạt
          </span>
        </div>
      </div>

      {/* Bảng Karaoke YouTube */}
      {youtubeKaraokeOpen && (
        <div className="rounded-3xl bg-gradient-to-br from-green-950 via-stone-950 to-green-950 border-2 border-red-700/80 p-5 sm:p-6 text-amber-50 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Karaoke YouTube trực tuyến
                </span>
                {hasSavedCustomYoutube && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    Đã lưu tùy chỉnh
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                {song.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasSavedCustomYoutube && (
                <button
                  type="button"
                  onClick={handleResetDefaultYoutube}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs font-semibold transition cursor-pointer"
                >
                  <RotateCcw size={14} />
                  Khôi phục bản gốc
                </button>
              )}

              <a
                href={youtubeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-green-950 text-xs font-bold transition"
              >
                Tìm beat trên YouTube ↗
              </a>
            </div>
          </div>

          {youtubeNotice && (
            <p className="text-xs text-amber-200/95 bg-black/30 border border-amber-400/20 rounded-xl px-3.5 py-2">
              {youtubeNotice}
            </p>
          )}

          {activeYoutubeId ? (
            <div className="relative w-full pt-[56.25%] rounded-2xl overflow-hidden border border-amber-400/35 bg-black shadow-lg">
              <iframe
                key={activeYoutubeId}
                className="absolute inset-0 w-full h-full"
                src={`https://www.youtube.com/embed/${activeYoutubeId}?rel=0`}
                title={`Karaoke ${song.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-amber-200">
                Chưa có ID video Karaoke YouTube cho bài hát này.
              </p>
              <p className="text-xs text-stone-300">
                Bấm <strong>“Tìm beat trên YouTube ↗”</strong> để mở danh sách beat phù hợp cho tác phẩm.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bảng điều khiển Chế độ Karaoke lời chữ khớp nhạc */}
      {karaokeMode && (
        <div className="rounded-2xl bg-gradient-to-r from-green-950 via-stone-950 to-green-950 text-amber-50 border border-amber-400/45 p-4 sm:p-5 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-green-950 flex items-center justify-center shadow-xs">
                <Tv size={20} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-amber-300">
                  Màn Hình Karaoke — {song.title}
                </h2>
                <p className="text-xs text-stone-300">
                  {syncWithAudio && isCurrentSong
                    ? `Đang khớp nhạc (${formatSeconds(currentTime)}) • ${
                        activeTimedInfo ? `Mốc câu: ${formatSeconds(activeTimedInfo.time)}` : ''
                      }`
                    : 'Nhấp vào câu bất kỳ hoặc dùng phím ↑ ↓ để chọn nhanh'}
                </p>
              </div>
            </div>

            {displayLines.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSyncWithAudio(false);
                    setAutoAdvanceLine(false);
                    setActiveLineIndex(0);
                    setLineProgress(0);
                  }}
                  title="Về dòng đầu tiên"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-amber-200 transition cursor-pointer"
                >
                  <RotateCcw size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSyncWithAudio(false);
                    setAutoAdvanceLine(false);
                    setLineProgress(0);
                    setActiveLineIndex((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={activeLineIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  <StepBack size={15} />
                  Dòng trước
                </button>

                <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-amber-400/25 text-xs font-bold text-amber-300 tabular-nums">
                  Dòng {activeLineIndex + 1} / {displayLines.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setSyncWithAudio(false);
                    setAutoAdvanceLine(false);
                    setLineProgress(0);
                    setActiveLineIndex((prev) =>
                      Math.min(displayLines.length - 1, prev + 1)
                    );
                  }}
                  disabled={activeLineIndex === displayLines.length - 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  Dòng sau
                  <StepForward size={15} />
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSyncWithAudio((prev) => {
                    const next = !prev;
                    if (next) {
                      setAutoAdvanceLine(false);
                      if (!isCurrentSong && onTogglePlay) {
                        onTogglePlay(song);
                      }
                    }
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  syncWithAudio
                    ? 'bg-emerald-400 text-green-950'
                    : 'bg-white/10 hover:bg-white/15 text-amber-200'
                }`}
              >
                <Radio size={14} />
                <span>{syncWithAudio ? 'Đang khớp theo nhạc' : 'Khớp lại theo nhạc'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoAdvanceLine((prev) => {
                    const next = !prev;
                    if (next) setSyncWithAudio(false);
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  autoAdvanceLine
                    ? 'bg-red-700 text-white ring-2 ring-amber-300/60'
                    : 'bg-amber-400 text-green-950 hover:bg-amber-300'
                }`}
              >
                {autoAdvanceLine ? <Pause size={15} /> : <Play size={15} />}
                <span>
                  {autoAdvanceLine ? 'Dừng tự chạy dòng' : 'Tự động chạy dòng'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onTogglePlay && onTogglePlay(song)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-amber-200 transition cursor-pointer"
              >
                {activePlaying ? <Pause size={15} /> : <Play size={15} />}
                <span>{activePlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}</span>
              </button>
            </div>

            {!syncWithAudio && (
              <div className="flex items-center gap-3">
                <label
                  htmlFor="line-speed-range"
                  className="text-xs font-semibold text-amber-200 tabular-nums"
                >
                  Tốc độ tự chạy:{' '}
                  <strong className="text-amber-300">{secondsPerLine}s</strong>
                </label>
                <input
                  id="line-speed-range"
                  type="range"
                  min={1.5}
                  max={7}
                  step={0.5}
                  value={secondsPerLine}
                  onChange={(e) => setSecondsPerLine(Number(e.target.value))}
                  className="w-28 sm:w-36 accent-amber-400 cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* HERO BANNER */}
      {!karaokeMode && (
        <div className="relative overflow-hidden rounded-3xl bg-green-950 border border-amber-500/30 shadow-lg">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-25 scale-110 blur-xl pointer-events-none"
            style={{ backgroundImage: `url(${song.cover})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-green-950/95 via-green-900/90 to-stone-950/95 pointer-events-none" />
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-red-600/15 blur-2xl pointer-events-none" />

          <div className="relative z-10 p-6 sm:p-8 md:p-10 flex flex-col md:flex-row gap-7 items-center md:items-stretch">
            <div className="relative shrink-0 group">
              <div
                className={`relative w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-2xl transition-transform duration-500 ${
                  activePlaying ? 'scale-[1.02]' : ''
                }`}
              >
                <img
                  src={song.cover}
                  alt={song.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onTogglePlay(song)}
                  aria-label={activePlaying ? 'Tạm dừng' : 'Phát bài hát'}
                  className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-amber-300"
                >
                  <div className="w-12 h-12 rounded-full bg-green-950/90 border border-amber-400 flex items-center justify-center shadow-lg">
                    {activePlaying ? (
                      <Pause size={22} />
                    ) : (
                      <Play size={22} className="ml-0.5" />
                    )}
                  </div>
                </button>
              </div>

              <div className="absolute -top-3 -left-3 w-9 h-9 rounded-xl bg-red-700 border-2 border-amber-300 text-amber-300 font-bold text-xs flex items-center justify-center shadow-md">
                #{String(song.id).padStart(2, '0')}
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between text-center md:text-left space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                    <Tag size={12} />
                    {song.category || 'Âm nhạc truyền thống'}
                  </span>

                  {activePlaying && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-600/90 text-white animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                      Đang phát nhạc
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-snug">
                  {song.title}
                </h1>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-sm text-stone-300 pt-1">
                  <span className="inline-flex items-center gap-2">
                    <User size={15} className="text-amber-400 shrink-0" />
                    <span>
                      Tác giả:{' '}
                      <strong className="text-white font-semibold">{song.artist}</strong>
                    </span>
                  </span>

                  {song.year && (
                    <span className="inline-flex items-center gap-2">
                      <Calendar size={15} className="text-amber-400 shrink-0" />
                      <span>
                        Năm: <strong className="text-white font-semibold">{song.year}</strong>
                      </span>
                    </span>
                  )}

                  {song.duration && (
                    <span className="inline-flex items-center gap-2">
                      <Clock size={15} className="text-amber-400 shrink-0" />
                      <span>
                        Thời lượng:{' '}
                        <strong className="text-white font-semibold">{song.duration}</strong>
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => onTogglePlay(song)}
                  className={`inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold tracking-wide transition-all shadow-md cursor-pointer ${
                    activePlaying
                      ? 'bg-red-700 hover:bg-red-600 text-white ring-2 ring-red-400/50'
                      : 'bg-amber-400 hover:bg-amber-300 text-green-950'
                  }`}
                >
                  {activePlaying ? (
                    <>
                      <Pause size={18} className="fill-current" />
                      Tạm dừng phát
                    </>
                  ) : (
                    <>
                      <Play size={18} className="fill-current" />
                      Nghe bài hát
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NỘI DUNG CHÍNH */}
      <div
        className={`grid grid-cols-1 ${
          karaokeMode ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
        } gap-6 items-start`}
      >
        {!karaokeMode && (
          <div className="lg:col-span-5 space-y-6">
            <article className="bg-gradient-to-b from-amber-50 to-orange-50/40 rounded-3xl border border-amber-500/30 p-6 sm:p-7 shadow-xs relative overflow-hidden">
              <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-amber-500/20">
                <div className="w-9 h-9 rounded-xl bg-red-700 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-green-950">
                    Hoàn cảnh sáng tác
                  </h2>
                  <p className="text-xs text-stone-500">Bối cảnh &amp; giá trị lịch sử</p>
                </div>
              </div>

              <blockquote className="relative">
                <p className="text-sm sm:text-[15px] leading-7 text-stone-800 whitespace-pre-line">
                  {song.history ||
                    'Đang cập nhật tư liệu về hoàn cảnh sáng tác của bài hát.'}
                </p>
              </blockquote>

              <div className="mt-6 pt-4 border-t border-amber-500/15 flex items-center justify-between text-xs text-amber-900/70 font-medium">
                <span>15 Bài hát quy định</span>
                <span>★ QĐND Việt Nam</span>
              </div>
            </article>

            <article className="bg-white rounded-3xl border border-green-900/20 p-6 sm:p-7 shadow-xs relative overflow-hidden">
              <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-stone-100">
                <div className="w-9 h-9 rounded-xl bg-green-900 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-green-950">
                    Ý nghĩa bài hát
                  </h2>
                  <p className="text-xs text-stone-500">
                    Thông điệp, lý tưởng &amp; giá trị giáo dục
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-[15px] leading-7 text-stone-800 whitespace-pre-line">
                {song.meaning ||
                  'Khơi dậy niềm tự hào dân tộc, tinh thần yêu nước, kỷ luật và ý chí quyết tâm hoàn thành xuất sắc nhiệm vụ bảo vệ Tổ quốc.'}
              </p>
            </article>
          </div>
        )}

        <article
          className={`${
            karaokeMode ? 'w-full' : 'lg:col-span-7'
          } bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-green-900 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-green-950">
                  {karaokeMode ? `Karaoke — ${song.title}` : 'Lời bài hát'}
                </h2>
                <p className="text-xs text-stone-500">
                  {karaokeMode
                    ? 'Câu sáng vàng là câu đang khớp theo nhịp nhạc'
                    : 'Văn bản chuẩn phục vụ sinh hoạt & biểu diễn'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setFontSizeIndex((prev) => Math.max(0, prev - 1))}
                  disabled={fontSizeIndex === 0}
                  title="Thu nhỏ cỡ chữ"
                  className="p-1.5 rounded-md text-stone-600 hover:bg-white hover:text-green-900 disabled:opacity-40 transition cursor-pointer"
                >
                  <ZoomOut size={15} />
                </button>
                <span className="px-1.5 text-xs font-semibold text-stone-600 select-none">
                  Cỡ chữ
                </span>
                <button
                  type="button"
                  onClick={() => setFontSizeIndex((prev) => Math.min(2, prev + 1))}
                  disabled={fontSizeIndex === 2}
                  title="Phóng to cỡ chữ"
                  className="p-1.5 rounded-md text-stone-600 hover:bg-white hover:text-green-900 disabled:opacity-40 transition cursor-pointer"
                >
                  <ZoomIn size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyLyrics}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-green-900 hover:text-amber-300 hover:border-green-900 text-xs font-medium text-stone-700 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-emerald-500" />
                    Đã chép
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    Sao chép
                  </>
                )}
              </button>
            </div>
          </div>

          {karaokeMode && displayLines.length > 0 ? (
            <div className="rounded-3xl bg-gradient-to-b from-green-950 via-stone-950 to-green-950 p-5 sm:p-8 border border-amber-400/35 space-y-2.5 max-h-[65vh] overflow-y-auto">
              {displayLines.map((line, idx) => {
                const isCurrentLine = idx === activeLineIndex;
                const isPastLine = idx < activeLineIndex;
                const lineStartTime = syncedLines[idx]?.time;

                return (
                  <button
                    key={idx}
                    ref={isCurrentLine ? activeLineRef : null}
                    type="button"
                    onClick={() => {
                      setSyncWithAudio(false);
                      setAutoAdvanceLine(false);
                      setLineProgress(0);
                      setActiveLineIndex(idx);
                    }}
                    className={`w-full text-center px-4 py-3 rounded-2xl transition-all duration-200 cursor-pointer block ${
                      isCurrentLine
                        ? 'bg-red-700/35 border border-amber-400/70 text-amber-300 font-extrabold scale-[1.02] shadow-md text-playing-glow'
                        : isPastLine
                        ? 'text-stone-400/75 hover:text-stone-200 font-medium'
                        : 'text-green-50/90 hover:text-amber-200 font-semibold'
                    } ${fontSizeClasses[fontSizeIndex]}`}
                  >
                    <div>{line}</div>
                    {isCurrentLine && (
                      <div className="mt-2 mx-auto max-w-xs space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 transition-all duration-150"
                            style={{
                              width: `${
                                syncWithAudio && isCurrentSong ? lineProgress : 100
                              }%`,
                            }}
                          />
                        </div>
                        {typeof lineStartTime === 'number' && (
                          <div className="text-[11px] font-semibold text-amber-200/80 tabular-nums">
                            {formatSeconds(lineStartTime)}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bg-stone-50/80 rounded-2xl p-5 sm:p-7 border border-stone-200/70">
              <div
                className={`${fontSizeClasses[fontSizeIndex]} text-stone-800 whitespace-pre-line font-normal tracking-normal transition-all`}
              >
                {song.lyrics || 'Lời bài hát đang được cập nhật.'}
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
