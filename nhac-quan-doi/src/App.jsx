import React, { useCallback, useState } from 'react';
import { songsData } from './data/songs';
import Header from './components/Header';
import SongListPage from './pages/SongListPage';
import SongDetailPage from './pages/SongDetailPage';
import AudioPlayerBar from './components/AudioPlayerBar';

export default function App() {
  const [currentSong, setCurrentSong] = useState(songsData[0] || null);
  const [selectedSong, setSelectedSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  

  const handleTogglePlaySong = useCallback(
    (song) => {
      const targetSong = song || currentSong || songsData[0];
      if (!targetSong) return;

      if (currentSong?.id === targetSong.id) {
        setIsPlaying((prev) => !prev);
        return;
      }
      setCurrentSong(targetSong);
      setIsPlaying(true);
    },
    [currentSong]
  );

  const handleOpenDetail = useCallback((song) => {
    if (!song) return;
    setSelectedSong(song);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackToList = useCallback(() => {
    setSelectedSong(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNext = useCallback(() => {
    if (!songsData.length || !currentSong) return;
    const idx = songsData.findIndex((s) => s.id === currentSong.id);
    const nextIdx = (idx + 1) % songsData.length;
    const nextSong = songsData[nextIdx];

    setCurrentSong(nextSong);
    setIsPlaying(true);
    if (selectedSong) {
      setSelectedSong(nextSong);
    }
  }, [currentSong, selectedSong]);

  const handlePrev = useCallback(() => {
    if (!songsData.length || !currentSong) return;
    const idx = songsData.findIndex((s) => s.id === currentSong.id);
    const prevIdx = (idx - 1 + songsData.length) % songsData.length;
    const prevSong = songsData[prevIdx];

    setCurrentSong(prevSong);
    setIsPlaying(true);
    if (selectedSong) {
      setSelectedSong(prevSong);
    }
  }, [currentSong, selectedSong]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-28 flex flex-col">
      <Header
        totalSongs={songsData.length}
        currentSong={currentSong}
        selectedSong={selectedSong}
        isPlaying={isPlaying}
        onBackToList={handleBackToList}
        onOpenDetail={handleOpenDetail}
      />

      <main className="flex-1">
        {selectedSong ? (
          <SongDetailPage
            song={selectedSong}
            isCurrentSong={currentSong?.id === selectedSong.id}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlaySong}
            onBack={handleBackToList}
          />
        ) : (
          <SongListPage
            songs={songsData}
            currentSongId={currentSong?.id}
            isPlaying={isPlaying}
            onSelectSong={handleTogglePlaySong}
            onOpenDetail={handleOpenDetail}
          />
        )}
      </main>

      <AudioPlayerBar
        song={currentSong}
        isPlaying={isPlaying}
        onTogglePlay={() => handleTogglePlaySong(currentSong)}
        onPrev={handlePrev}
        onNext={handleNext}
        onEnded={handleNext}
        onOpenDetail={handleOpenDetail}
      />
    </div>
  );
}