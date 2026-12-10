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
  Mic2,
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  Tv,
  StepBack,
  StepForward,
  RotateCcw,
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
  const [practiceMode, setPracticeMode] = useState(false);
  const [activeStanzaIndex, setActiveStanzaIndex] = useState(0);

  // Chế độ Karaoke lời chữ
  const [karaokeMode, setKaraokeMode] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [autoAdvanceLine, setAutoAdvanceLine] = useState(false);
  const [secondsPerLine, setSecondsPerLine] = useState(3.2);
  const [syncWithAudio, setSyncWithAudio] = useState(true);
  const activeLineRef = useRef(null);

  // Chế độ Karaoke YouTube + lưu localStorage theo từng bài
  const [youtubeKaraokeOpen, setYoutubeKaraokeOpen] = useState(false);
  const [customYoutubeInput, setCustomYoutubeInput] = useState('');
  const [activeYoutubeId, setActiveYoutubeId] = useState('');
  const [hasSavedCustomYoutube, setHasSavedCustomYoutube] = useState(false);
  const [youtubeNotice, setYoutubeNotice] = useState('');

  // Máy gõ nhịp hỗ trợ giữ nhịp tập hát
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(96);
  const [beatCount, setBeatCount] = useState(0);
  const audioCtxRef = useRef(null);

  const stanzas = useMemo(() => {
    if (!song?.lyrics) return [];
    return song.lyrics
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);
  }, [song?.lyrics]);

  const lyricLines = useMemo(() => {
    if (!song?.lyrics) return [];
    return song.lyrics
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [song?.lyrics]);

  const syncedLines = useMemo(() => {
    if (Array.isArray(song?.timedLyrics) && song.timedLyrics.length > 0) {
      return song.timedLyrics;
    }

    if (!lyricLines.length) return [];

    const parts = (song?.duration || '03:30').split(':').map(Number);
    const totalSec =
      parts.length === 2 && !parts.some(Number.isNaN)
        ? parts[0] * 60 + parts[1]
        : lyricLines.length * 4;
    const step = totalSec / lyricLines.length;

    return lyricLines.map((text, idx) => ({
      time: Math.round(idx * step),
      text,
    }));
  }, [song?.timedLyrics, song?.duration, lyricLines]);

  useEffect(() => {
    setActiveStanzaIndex(0);
    setActiveLineIndex(0);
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

  // Đồng bộ dòng Karaoke theo thời gian thực của file audio MP3
  useEffect(() => {
    if (!karaokeMode || !syncWithAudio || !isCurrentSong || !syncedLines.length) {
      return;
    }

    let matchedIndex = 0;
    for (let i = 0; i < syncedLines.length; i += 1) {
      if (currentTime >= syncedLines[i].time) {
        matchedIndex = i;
      } else {
        break;
      }
    }

    setActiveLineIndex(matchedIndex);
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

  // Tự động chuyển dòng khi bật AutoAdvance trong Karaoke
  useEffect(() => {
    if (!karaokeMode || !autoAdvanceLine || lyricLines.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveLineIndex((prev) => {
        if (prev >= lyricLines.length - 1) {
          setAutoAdvanceLine(false);
          return prev;
        }
        return prev + 1;
      });
    }, Math.max(1000, Math.round(secondsPerLine * 1000)));

    return () => window.clearInterval(timer);
  }, [karaokeMode, autoAdvanceLine, secondsPerLine, lyricLines.length]);

  // Hỗ trợ phím mũi tên Lên/Xuống để nhảy dòng karaoke nhanh
  useEffect(() => {
    if (!karaokeMode || !lyricLines.length) return;

    const onKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSyncWithAudio(false);
        setActiveLineIndex((prev) => Math.min(lyricLines.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSyncWithAudio(false);
        setActiveLineIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [karaokeMode, lyricLines.length]);

  // Phát tiếng tick nhịp gọn nhẹ bằng Web Audio API khi bật máy gõ nhịp
  useEffect(() => {
    if (!metronomeOn) {
      setBeatCount(0);
      return;
    }

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }

    let step = 0;
    const playTick = () => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;

      const isDownbeat = step % 4 === 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = isDownbeat ? 880 : 620;

      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(
        isDownbeat ? 0.14 : 0.08,
        now + 0.008
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);

      setBeatCount((step % 4) + 1);
      step += 1;
    };

    playTick();
    const intervalMs = Math.max(300, Math.round((60 / bpm) * 1000));
    const timer = window.setInterval(playTick, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [metronomeOn, bpm]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const isFocusedReadingMode = practiceMode || karaokeMode;

  const fontSizeClasses = isFocusedReadingMode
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
        setPracticeMode(false);
        setYoutubeKaraokeOpen(false);
        setActiveLineIndex(0);
        setSyncWithAudio(true);
      } else {
        setAutoAdvanceLine(false);
      }
      return next;
    });
  };

  const handleTogglePractice = () => {
    setPracticeMode((prev) => {
      const next = !prev;
      if (next) {
        setKaraokeMode(false);
        setYoutubeKaraokeOpen(false);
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
        setPracticeMode(false);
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

          <button
            type="button"
            onClick={handleTogglePractice}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-xs cursor-pointer ${
              practiceMode
                ? 'bg-red-700 text-amber-200 ring-2 ring-amber-400/60'
                : 'bg-green-950 text-amber-300 hover:bg-green-900'
            }`}
          >
            <Mic2 size={16} />
            <span>{practiceMode ? 'Đang bật Tập Hát' : 'Chế độ Tập Hát'}</span>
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

          {/* <form
            onSubmit={handleSaveCustomYoutube}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={customYoutubeInput}
              onChange={(e) => setCustomYoutubeInput(e.target.value)}
              placeholder="Dán link hoặc ID video Karaoke YouTube để lưu cho bài này (VD: https://youtu.be/...)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-black/40 border border-amber-400/30 text-xs sm:text-sm text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-amber-200 text-xs sm:text-sm font-bold transition cursor-pointer shrink-0"
            >
              Lưu &amp; phát
            </button>
          </form> */}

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
                Bấm <strong>“Tìm beat trên YouTube ↗”</strong>, sao chép link video rồi dán vào ô phía trên để lưu và phát ngay.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bảng điều khiển Chế độ Karaoke lời chữ */}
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
                  Tự động khớp theo file audio khi đang phát, hoặc nhấp dòng / dùng phím ↑ ↓ để chọn
                </p>
              </div>
            </div>

            {lyricLines.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSyncWithAudio(false);
                    setAutoAdvanceLine(false);
                    setActiveLineIndex(0);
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
                    setActiveLineIndex((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={activeLineIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  <StepBack size={15} />
                  Dòng trước
                </button>

                <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-amber-400/25 text-xs font-bold text-amber-300 tabular-nums">
                  Dòng {activeLineIndex + 1} / {lyricLines.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setSyncWithAudio(false);
                    setAutoAdvanceLine(false);
                    setActiveLineIndex((prev) =>
                      Math.min(lyricLines.length - 1, prev + 1)
                    );
                  }}
                  disabled={activeLineIndex === lyricLines.length - 1}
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
                    if (next) setAutoAdvanceLine(false);
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  syncWithAudio
                    ? 'bg-emerald-500 text-green-950'
                    : 'bg-white/10 hover:bg-white/15 text-amber-200'
                }`}
              >
                <span>{syncWithAudio ? 'Đang khớp theo nhạc' : 'Tự do chọn dòng'}</span>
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
                <span>{activePlaying ? 'Tạm dừng nhạc' : 'Phát nhạc nền'}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="line-speed-range"
                className="text-xs font-semibold text-amber-200 tabular-nums"
              >
                Nhịp chuyển dòng:{' '}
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
          </div>
        </div>
      )}

      {/* Bảng điều khiển Chế độ Tập Hát khi bật */}
      {practiceMode && (
        <div className="rounded-2xl bg-green-950 text-amber-50 border border-amber-400/40 p-4 sm:p-5 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-700 text-amber-300 flex items-center justify-center">
                <Mic2 size={18} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-amber-300">
                  Bảng Hỗ Trợ Tập Hát Tập Thể
                </h2>
                <p className="text-xs text-green-100/80">
                  Chuyển từng khổ ca từ và bật nhịp gõ đều bước để tập đồng thanh
                </p>
              </div>
            </div>

            {stanzas.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveStanzaIndex((prev) => Math.max(0, prev - 1))
                  }
                  disabled={activeStanzaIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  <ChevronUp size={15} />
                  Khổ trước
                </button>

                <span className="px-2.5 py-1 rounded-lg bg-black/30 text-xs font-bold text-amber-300 tabular-nums">
                  Khổ {activeStanzaIndex + 1} / {stanzas.length}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setActiveStanzaIndex((prev) =>
                      Math.min(stanzas.length - 1, prev + 1)
                    )
                  }
                  disabled={activeStanzaIndex === stanzas.length - 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-amber-200 transition cursor-pointer"
                >
                  Khổ sau
                  <ChevronDown size={15} />
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMetronomeOn((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  metronomeOn
                    ? 'bg-amber-400 text-green-950'
                    : 'bg-white/10 hover:bg-white/15 text-amber-200'
                }`}
              >
                {metronomeOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                <span>{metronomeOn ? 'Tắt nhịp gõ' : 'Bật nhịp gõ'}</span>
              </button>

              <div className="flex items-center gap-1.5" aria-label="Đèn báo phách nhịp">
                {[1, 2, 3, 4].map((beat) => {
                  const activeBeat = metronomeOn && beatCount === beat;
                  return (
                    <span
                      key={beat}
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center border transition-all ${
                        activeBeat
                          ? beat === 1
                            ? 'bg-red-600 border-amber-300 text-white scale-110'
                            : 'bg-amber-400 border-amber-200 text-green-950 scale-110'
                          : 'bg-black/30 border-white/15 text-stone-400'
                      }`}
                    >
                      {beat}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="bpm-range"
                className="text-xs font-semibold text-amber-200 tabular-nums"
              >
                Tốc độ: <strong className="text-amber-300">{bpm} BPM</strong>
              </label>
              <input
                id="bpm-range"
                type="range"
                min={60}
                max={140}
                step={2}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-28 sm:w-36 accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* HERO BANNER */}
      {!isFocusedReadingMode && (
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
          isFocusedReadingMode ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
        } gap-6 items-start`}
      >
        {!isFocusedReadingMode && (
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
            isFocusedReadingMode ? 'w-full' : 'lg:col-span-7'
          } bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-green-900 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-green-950">
                  {karaokeMode
                    ? `Karaoke — ${song.title}`
                    : practiceMode
                    ? `Lời bài hát — ${song.title}`
                    : 'Lời bài hát'}
                </h2>
                <p className="text-xs text-stone-500">
                  {karaokeMode
                    ? 'Dòng chữ sáng vàng là câu đang hát'
                    : practiceMode
                    ? 'Nhấp vào từng khổ để đánh dấu khổ đang tập hát'
                    : 'Văn bản chuẩn phục vụ sinh hoạt & tập hát'}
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

          {karaokeMode && lyricLines.length > 0 ? (
            <div className="rounded-3xl bg-gradient-to-b from-green-950 via-stone-950 to-green-950 p-5 sm:p-8 border border-amber-400/35 space-y-2.5 max-h-[65vh] overflow-y-auto">
              {lyricLines.map((line, idx) => {
                const isCurrentLine = idx === activeLineIndex;
                const isPastLine = idx < activeLineIndex;
                return (
                  <button
                    key={idx}
                    ref={isCurrentLine ? activeLineRef : null}
                    type="button"
                    onClick={() => {
                      setSyncWithAudio(false);
                      setAutoAdvanceLine(false);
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
                    {line}
                  </button>
                );
              })}
            </div>
          ) : practiceMode && stanzas.length > 0 ? (
            <div className="space-y-4">
              {stanzas.map((stanza, idx) => {
                const isActive = idx === activeStanzaIndex;
                return (
                  <div
                    key={idx}
                    onClick={() => setActiveStanzaIndex(idx)}
                    className={`rounded-2xl p-5 sm:p-6 border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-amber-50/90 border-red-700 ring-2 ring-amber-400/40 shadow-sm'
                        : 'bg-stone-50/60 border-stone-200/80 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-red-700 text-amber-200'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        Khổ {idx + 1}
                      </span>
                      {isActive && (
                        <span className="text-xs font-semibold text-red-700">
                          Đang tập khổ này
                        </span>
                      )}
                    </div>
                    <div
                      className={`${fontSizeClasses[fontSizeIndex]} text-stone-900 whitespace-pre-line font-medium`}
                    >
                      {stanza}
                    </div>
                  </div>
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