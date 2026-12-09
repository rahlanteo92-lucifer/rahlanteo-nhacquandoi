import React, { useCallback, useMemo, useState } from 'react';
import { songsData } from './data/songs';
import SongListPage from './pages/SongListPage';
import SongDetailPage from './pages/SongDetailPage';
import AudioPlayerBar from './components/AudioPlayerBar';

export default function App() {
  const [view, setView] = useState('list'); // 'list' | 'detail'
  const [selectedSongId, setSelectedSongId] = useState(songsData[0]?.id ?? null);
  const [currentSongId, setCurrentSongId] = useState(songsData[0]?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);

  const selectedSong = useMemo(
    () => songsData.find((s) => s.id === selectedSongId) || null,
    [selectedSongId]
  );

  const currentSong = useMemo(
    () => songsData.find((s) => s.id === currentSongId) || null,
    [currentSongId]
  );

  // Phát hoặc tạm dừng khi bấm nút phát ở danh sách / chi tiết / thanh player
  const handleTogglePlay = useCallback(
    (song) => {
      const targetSong = song || currentSong || songsData[0];
      if (!targetSong) return;

      if (targetSong.id === currentSongId) {
        setIsPlaying((prev) => !prev);
      } else {
        setCurrentSongId(targetSong.id);
        setIsPlaying(true);
      }
    },
    [currentSong, currentSongId]
  );

  // Mở trang chi tiết bài hát
  const handleOpenDetail = useCallback((song) => {
    if (!song) return;
    setSelectedSongId(song.id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Quay lại danh sách bài hát
  const handleBackToList = useCallback(() => {
    setView('list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Chuyển sang bài tiếp theo (vòng lặp từ cuối về đầu)
  const handleNext = useCallback(() => {
    if (!songsData.length) return;
    const currentIndex = songsData.findIndex((s) => s.id === currentSongId);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % songsData.length : 0;
    const nextSong = songsData[nextIndex];

    setCurrentSongId(nextSong.id);
    setIsPlaying(true);
    if (view === 'detail') {
      setSelectedSongId(nextSong.id);
    }
  }, [currentSongId, view]);

  // Chuyển về bài trước đó (vòng lặp từ đầu về cuối)
  const handlePrev = useCallback(() => {
    if (!songsData.length) return;
    const currentIndex = songsData.findIndex((s) => s.id === currentSongId);
    const prevIndex =
      currentIndex > 0 ? currentIndex - 1 : songsData.length - 1;
    const prevSong = songsData[prevIndex];

    setCurrentSongId(prevSong.id);
    setIsPlaying(true);
    if (view === 'detail') {
      setSelectedSongId(prevSong.id);
    }
  }, [currentSongId, view]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col">
      {/* chừa khoảng trống dưới để không bị AudioPlayerBar che nội dung */}
      <main className="flex-1 pb-28">
        {view === 'detail' ? (
          <SongDetailPage
            song={selectedSong}
            isCurrentSong={selectedSong?.id === currentSongId}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onBack={handleBackToList}
          />
        ) : (
          <SongListPage
            songs={songsData}
            currentSongId={currentSongId}
            isPlaying={isPlaying}
            onSelectSong={handleTogglePlay}
            onOpenDetail={handleOpenDetail}
          />
        )}
      </main>

      <AudioPlayerBar
        song={currentSong}
        isPlaying={isPlaying}
        onTogglePlay={() => handleTogglePlay(currentSong)}
        onPrev={handlePrev}
        onNext={handleNext}
        onEnded={handleNext}
        onOpenDetail={handleOpenDetail}
      />
    </div>
  );
}