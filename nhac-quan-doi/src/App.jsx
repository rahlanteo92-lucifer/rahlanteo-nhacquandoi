import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { songsData } from './data/songs';
import Player from './components/Player';

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentSong = songsData[currentIndex] || null;

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % songsData.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + songsData.length) % songsData.length);
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-28">
      <header className="bg-green-900 text-amber-50 px-6 py-5 border-b-4 border-red-700">
        <h1 className="text-2xl font-bold tracking-wide text-amber-300">
          Kho Nhạc Quân Đội
        </h1>
        <p className="text-sm text-green-100 mt-1">
          Hành khúc, nhạc cách mạng và tư liệu lịch sử âm nhạc
        </p>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        <h2 className="text-lg font-semibold mb-4 text-green-950">Danh sách bài hát</h2>
        <div className="grid gap-3">
          {songsData.map((song, idx) => {
            const active = idx === currentIndex;
            return (
              <div
                key={song.id}
                onClick={() => setCurrentIndex(idx)}
                className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition ${
                  active
                    ? 'bg-amber-50 border-red-700 shadow-sm'
                    : 'bg-white border-stone-200 hover:border-green-800'
                }`}
              >
                <div className="flex items-center gap-4">
                  <img
                    src={song.cover}
                    alt={song.title}
                    className="w-14 h-14 rounded object-cover"
                  />
                  <div>
                    <div className="font-bold text-stone-900">{song.title}</div>
                    <div className="text-sm text-stone-600">
                      {song.artist} · {song.category} · {song.year}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-stone-500">{song.duration}</span>
                  <span className="p-2 rounded-full bg-green-900 text-amber-300">
                    <Play size={16} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Player
        currentSong={currentSong}
        onNext={handleNext}
        onPrev={handlePrev}
      />
    </div>
  );
}