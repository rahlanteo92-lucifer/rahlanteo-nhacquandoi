import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';

export default function Player({ currentSong, onNext, onPrev }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    if (currentSong && audioRef.current) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [currentSong]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (audio && audio.duration) {
      setProgress((audio.currentTime / audio.duration) * 100);
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (audio && audio.duration) {
      const newProgress = Number(e.target.value);
      audio.currentTime = (newProgress / 100) * audio.duration;
      setProgress(newProgress);
    }
  };

  if (!currentSong) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-green-950 text-amber-50 px-6 py-3 border-t border-amber-600/30 flex items-center justify-between gap-4">
      <audio
        ref={audioRef}
        src={currentSong.audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={onNext}
      />

      <div className="flex items-center gap-3 w-1/3 min-w-0">
        <img
          src={currentSong.cover}
          alt={currentSong.title}
          className="w-12 h-12 rounded object-cover border border-amber-500/60 shrink-0"
        />
        <div className="truncate">
          <div className="font-bold text-amber-400 truncate">{currentSong.title}</div>
          <div className="text-xs text-green-200 truncate">{currentSong.artist}</div>
        </div>
      </div>

      <div className="flex flex-col items-center w-1/3">
        <div className="flex items-center gap-6 mb-1.5">
          <button onClick={onPrev} className="hover:text-amber-400" aria-label="Bài trước">
            <SkipBack size={20} />
          </button>
          <button
            onClick={togglePlay}
            className="bg-red-700 hover:bg-red-600 text-white p-2.5 rounded-full shadow"
            aria-label={isPlaying ? "Tạm dừng" : "Phát"}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button onClick={onNext} className="hover:text-amber-400" aria-label="Bài tiếp">
            <SkipForward size={20} />
          </button>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={handleSeek}
          className="w-full h-1.5 bg-green-800 rounded-lg cursor-pointer accent-amber-400"
        />
      </div>

      <div className="flex items-center justify-end gap-2 w-1/3">
        <Volume2 size={20} className="text-amber-400 shrink-0" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          defaultValue="1"
          onChange={(e) => {
            if (audioRef.current) audioRef.current.volume = Number(e.target.value);
          }}
          className="w-24 h-1.5 bg-green-800 rounded-lg cursor-pointer accent-amber-400"
        />
      </div>
    </div>
  );
}