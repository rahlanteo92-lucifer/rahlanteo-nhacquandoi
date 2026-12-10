import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  FileText,
  Music,
} from 'lucide-react';

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 0;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export default function AudioPlayerBar({
  song,
  isPlaying = false,
  onTimeUpdate,
  onTogglePlay,
  onPrev,
  onNext,
  onEnded,
  onOpenDetail,
}) {
  const audioRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);

  const fallbackDuration = parseDurationToSeconds(song?.duration);
  const totalDuration = duration > 0 ? duration : fallbackDuration;

  const notifyTimeUpdate = (timeVal) => {
    const safeTime = Number.isFinite(timeVal) && timeVal >= 0 ? timeVal : 0;
    setCurrentTime(safeTime);
    if (typeof onTimeUpdate === 'function') {
      onTimeUpdate(safeTime);
    }
  };

  // Cập nhật nguồn nhạc khi đổi bài hát
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song) return;

    notifyTimeUpdate(0);
    setDuration(0);

    if (song.audioUrl) {
      audio.src = song.audioUrl;
      audio.load();
      if (isPlaying) {
        audio.play().catch(() => {
          // Trình duyệt có thể chặn autoplay nếu chưa có tương tác người dùng
        });
      }
    }
  }, [song?.id, song?.audioUrl]);

  // Đồng bộ trạng thái Phát / Tạm dừng
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song?.audioUrl) return;

    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying, song?.id]);

  // Đồng bộ âm lượng và chế độ tắt tiếng
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  if (!song) return null;

  const handleSeek = (e) => {
    const nextTime = Number(e.target.value);
    notifyTimeUpdate(nextTime);
    if (
      audioRef.current &&
      Number.isFinite(audioRef.current.duration) &&
      audioRef.current.duration > 0
    ) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      if (volume === 0) setVolume(0.7);
    } else {
      setIsMuted(true);
    }
  };

  const progressPercent =
    totalDuration > 0
      ? Math.min(100, Math.max(0, (currentTime / totalDuration) * 100))
      : 0;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-green-950/95 backdrop-blur-md border-t border-amber-500/35 text-white shadow-2xl">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => notifyTimeUpdate(e.currentTarget.currentTime || 0)}
        onSeeked={(e) => notifyTimeUpdate(e.currentTarget.currentTime || 0)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onEnded={() => {
          notifyTimeUpdate(0);
          if (onEnded) {
            onEnded();
          } else if (onNext) {
            onNext();
          }
        }}
        onError={() => {
          // Giữ giao diện ổn định khi chưa có file âm thanh vật lý
        }}
      />

      {/* Thanh tiến trình mỏng chạy dọc mép trên của trình phát */}
      <div className="relative h-1.5 w-full bg-green-900/80 group">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-red-600 transition-all duration-150"
          style={{ width: `${progressPercent}%` }}
        />
        <input
          type="range"
          min={0}
          max={totalDuration > 0 ? totalDuration : 100}
          step={1}
          value={Math.min(currentTime, totalDuration > 0 ? totalDuration : 100)}
          onChange={handleSeek}
          aria-label="Thanh tiến trình bài hát"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 sm:gap-6">
        {/* Thông tin bài hát hiện tại */}
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:max-w-[36%]">
          <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-amber-400/50 shrink-0 shadow-sm bg-green-900 flex items-center justify-center">
            {song.cover ? (
              <img
                src={song.cover}
                alt={song.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <Music size={20} className="text-amber-300" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(song)}
                  className="font-bold text-sm text-white hover:text-amber-300 truncate text-left transition cursor-pointer"
                >
                  {song.title}
                </button>
              ) : (
                <p className="font-bold text-sm text-white truncate">{song.title}</p>
              )}
            </div>
            <p className="text-xs text-stone-300 truncate">{song.artist}</p>
          </div>
        </div>

        {/* Cụm nút điều khiển trung tâm & thời gian */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Bài trước"
              className="p-2 rounded-full text-stone-200 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
            >
              <SkipBack size={18} />
            </button>

            <button
              type="button"
              onClick={() => onTogglePlay && onTogglePlay(song)}
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-md transition cursor-pointer ${
                isPlaying
                  ? 'bg-red-700 hover:bg-red-600 text-white ring-2 ring-red-400/40'
                  : 'bg-amber-400 hover:bg-amber-300 text-green-950'
              }`}
            >
              {isPlaying ? (
                <Pause size={19} className="fill-current" />
              ) : (
                <Play size={19} className="fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Bài tiếp theo"
              className="p-2 rounded-full text-stone-200 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
            >
              <SkipForward size={18} />
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-stone-300 tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span className="text-stone-500">/</span>
            <span>{formatTime(totalDuration)}</span>
          </div>
        </div>

        {/* Điều chỉnh âm lượng & nút xem lời */}
        <div className="hidden md:flex items-center justify-end gap-3 flex-1 sm:max-w-[32%]">
          {onOpenDetail && (
            <button
              type="button"
              onClick={() => onOpenDetail(song)}
              title="Xem lời bài hát và hoàn cảnh sáng tác"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-amber-300 text-xs font-medium transition cursor-pointer"
            >
              <FileText size={14} />
              <span>Lời ca</span>
            </button>
          )}

          <div className="flex items-center gap-2 w-28">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted || volume === 0 ? 'Bật âm lượng' : 'Tắt tiếng'}
              className="p-1.5 rounded-lg text-stone-200 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const nextVol = Number(e.target.value);
                setVolume(nextVol);
                if (nextVol > 0 && isMuted) setIsMuted(false);
              }}
              aria-label="Điều chỉnh âm lượng"
              className="w-full h-1.5 bg-green-900 rounded-lg accent-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}