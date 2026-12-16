import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase/config';
import { songsData as initialSongsData } from './data/songs';
import { fetchSongsFromFirebase } from './services/songsFirebaseService';
import { ensureUserProfile } from './services/userRoleService';
import Header from './components/Header';
import SongListPage from './pages/SongListPage';
import SongDetailPage from './pages/SongDetailPage';
import AudioPlayerBar from './components/AudioPlayerBar';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';
import AuthModal from './components/AuthModal';

export default function App() {
  const [songs, setSongs] = useState(initialSongsData);
  const [dataSource, setDataSource] = useState('local');
  const [isLoadingSongs, setIsLoadingSongs] = useState(true);
  const [syncError, setSyncError] = useState('');

  const [currentSong, setCurrentSong] = useState(initialSongsData[0] || null);
  const [selectedSong, setSelectedSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState('guest'); // 'guest' | 'user' | 'admin'
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'

  const loadSongs = useCallback(async () => {
    setIsLoadingSongs(true);
    setSyncError('');
    try {
      const result = await fetchSongsFromFirebase({ autoSeedIfEmpty: true });
      const nextList =
        Array.isArray(result?.songs) && result.songs.length > 0
          ? result.songs
          : initialSongsData;

      setSongs(nextList);
      setDataSource(result?.source || 'local');

      setCurrentSong((prev) => {
        if (!prev) return nextList[0] || null;
        return (
          nextList.find((item) => String(item.id) === String(prev.id)) ||
          nextList[0] ||
          null
        );
      });

      setSelectedSong((prev) => {
        if (!prev) return null;
        return (
          nextList.find((item) => String(item.id) === String(prev.id)) || null
        );
      });
    } catch (err) {
      setSyncError(err?.message || 'Không thể tải danh sách bài hát từ Firebase.');
      setDataSource('local-fallback');
    } finally {
      setIsLoadingSongs(false);
    }
  }, []);

  useEffect(() => {
    loadSongs();
  }, [loadSongs]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user || null);
      if (!user) {
        setUserRole('guest');
        setIsAdminOpen(false);
        setIsProfileOpen(false);
        return;
      }

      try {
        const profile = await ensureUserProfile(user);
        const nextRole = profile?.role === 'admin' ? 'admin' : 'user';
        setUserRole(nextRole);
        if (nextRole !== 'admin') {
          setIsAdminOpen(false);
        }
      } catch {
        setUserRole('user');
        setIsAdminOpen(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const isAdmin = userRole === 'admin';

  const handleOpenAuth = useCallback((mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleLogout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    setIsAdminOpen(false);
    setIsProfileOpen(false);
  }, []);

  const handleTogglePlaySong = useCallback(
    (song) => {
      const targetSong = song || currentSong || songs[0];
      if (!targetSong) return;

      if (currentSong?.id === targetSong.id) {
        setIsPlaying((prev) => !prev);
        return;
      }
      setCurrentSong(targetSong);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [currentSong, songs]
  );

  const handlePauseAudio = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleOpenDetail = useCallback((song) => {
    if (!song) return;
    setIsAdminOpen(false);
    setIsProfileOpen(false);
    setSelectedSong(song);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackToList = useCallback(() => {
    setIsAdminOpen(false);
    setIsProfileOpen(false);
    setSelectedSong(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenAdmin = useCallback(() => {
    if (!isAdmin) return;
    setIsProfileOpen(false);
    setSelectedSong(null);
    setIsAdminOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isAdmin]);

  const handleOpenProfile = useCallback(() => {
    if (!currentUser) return;
    setIsAdminOpen(false);
    setSelectedSong(null);
    setIsProfileOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentUser]);

  const handleNext = useCallback(() => {
    if (!songs.length || !currentSong) return;
    const idx = songs.findIndex((s) => String(s.id) === String(currentSong.id));
    const nextIdx = idx < 0 ? 0 : (idx + 1) % songs.length;
    const nextSong = songs[nextIdx];

    setCurrentSong(nextSong);
    setCurrentTime(0);
    setIsPlaying(true);
    if (selectedSong) {
      setSelectedSong(nextSong);
    }
  }, [songs, currentSong, selectedSong]);

  const handlePrev = useCallback(() => {
    if (!songs.length || !currentSong) return;
    const idx = songs.findIndex((s) => String(s.id) === String(currentSong.id));
    const prevIdx = idx < 0 ? 0 : (idx - 1 + songs.length) % songs.length;
    const prevSong = songs[prevIdx];

    setCurrentSong(prevSong);
    setCurrentTime(0);
    setIsPlaying(true);
    if (selectedSong) {
      setSelectedSong(prevSong);
    }
  }, [songs, currentSong, selectedSong]);

  const isSelectedSongCurrent =
    Boolean(selectedSong) &&
    Boolean(currentSong) &&
    String(currentSong.id) === String(selectedSong.id);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-28 flex flex-col">
      <Header
        totalSongs={songs.length}
        currentSong={currentSong}
        selectedSong={selectedSong}
        isPlaying={isPlaying}
        isAdminOpen={isAdminOpen}
        isProfileOpen={isProfileOpen}
        isAdmin={isAdmin}
        currentUser={currentUser}
        userRole={userRole}
        dataSource={dataSource}
        onBackToList={handleBackToList}
        onOpenDetail={handleOpenDetail}
        onOpenAdmin={handleOpenAdmin}
        onOpenProfile={handleOpenProfile}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      {syncError && (
        <div className="max-w-5xl w-full mx-auto px-4 pt-3">
          <div className="rounded-xl bg-amber-50 border border-amber-400/60 px-4 py-2.5 text-xs text-amber-950 flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={loadSongs}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {isLoadingSongs && songs.length === 0 ? (
          <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-stone-600">
            Đang đồng bộ danh sách bài hát...
          </div>
        ) : isProfileOpen && currentUser ? (
          <ProfilePage
            currentUser={currentUser}
            userRole={userRole}
            onProfileUpdated={(newName) => {
              setCurrentUser((prev) =>
                prev ? { ...prev, displayName: newName } : prev
              );
            }}
            onBack={handleBackToList}
          />
        ) : isAdminOpen && isAdmin ? (
          <AdminPage
            songs={songs}
            dataSource={dataSource}
            onSaved={async () => {
              await loadSongs();
            }}
            onBack={handleBackToList}
          />
        ) : selectedSong ? (
          <SongDetailPage
            song={selectedSong}
            isCurrentSong={isSelectedSongCurrent}
            isPlaying={isPlaying}
            currentTime={isSelectedSongCurrent ? currentTime : 0}
            onTogglePlay={handleTogglePlaySong}
            onPauseAudio={handlePauseAudio}
            onBack={handleBackToList}
          />
        ) : (
          <SongListPage
            songs={songs}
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
        onTimeUpdate={setCurrentTime}
        onTogglePlay={() => handleTogglePlaySong(currentSong)}
        onPrev={handlePrev}
        onNext={handleNext}
        onEnded={handleNext}
        onOpenDetail={handleOpenDetail}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}