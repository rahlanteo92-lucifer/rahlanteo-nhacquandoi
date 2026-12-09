import React, { useMemo, useState } from 'react';
import {
  Search,
  Play,
  Pause,
  Music,
  RotateCcw,
  X,
  FileText,
  Sparkles,
  Clock,
  LayoutGrid,
  List,
} from 'lucide-react';

const CATEGORIES = [
  'Tất cả',
  'Quốc tế ca - Hành khúc',
  'Quốc ca - Hành khúc',
  'Lãnh tụ ca',
  'Đảng ca',
  'Hành khúc',
  'Hành khúc truyền thống',
  'Hành khúc lịch sử',
  'Đoàn ca - Hành khúc',
  'Ca khúc cách mạng',
  'Ca khúc truyền thống',
  'Ca khúc quân đội hiện đại',
  'Ca khúc quê hương - đất nước',
];

export default function SongListPage({
  songs = [],
  currentSongId,
  isPlaying = false,
  onSelectSong,
  onOpenDetail,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const categoryCounts = useMemo(() => {
    const map = { 'Tất cả': songs.length };
    for (const song of songs) {
      if (song.category) {
        map[song.category] = (map[song.category] || 0) + 1;
      }
    }
    return map;
  }, [songs]);

  const visibleCategories = useMemo(() => {
    return CATEGORIES.filter(
      (cat) => cat === 'Tất cả' || (categoryCounts[cat] || 0) > 0
    );
  }, [categoryCounts]);

  const filteredSongs = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return songs.filter((song) => {
      const matchesCategory =
        selectedCategory === 'Tất cả' || song.category === selectedCategory;

      const matchesKeyword =
        !keyword ||
        song.title?.toLowerCase().includes(keyword) ||
        song.artist?.toLowerCase().includes(keyword) ||
        song.category?.toLowerCase().includes(keyword);

      return matchesCategory && matchesKeyword;
    });
  }, [songs, searchQuery, selectedCategory]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Tất cả');
  };

  const hasActiveFilter =
    Boolean(searchQuery.trim()) || selectedCategory !== 'Tất cả';

  return (
    <section className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Header trang */}
      <div className="rounded-3xl bg-gradient-to-br from-green-950 via-green-900 to-stone-950 border border-amber-500/30 p-6 sm:p-7 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30">
            <Sparkles size={13} />
            Chương trình ca múa nhạc quy định
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            15 Bài Hát Quy Định Trong QĐND Việt Nam
          </h1>
          <p className="text-sm text-stone-300">
            Tra cứu tác giả, năm sáng tác, hoàn cảnh ra đời, ý nghĩa và lời ca phục vụ sinh hoạt tập thể.
          </p>
        </div>

        <div className="shrink-0 self-start sm:self-center px-4 py-2.5 rounded-2xl bg-black/25 border border-amber-400/25 text-center">
          <div className="text-2xl font-extrabold text-amber-300 leading-none">
            {songs.length}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-stone-300 mt-1">
            Bài hát chuẩn
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm & bộ lọc chủ đề */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên bài hát, nhạc sĩ hoặc chủ đề..."
              aria-label="Tìm theo tên bài hát, nhạc sĩ hoặc chủ đề"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-green-800 focus:ring-2 focus:ring-green-800/15 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-sm font-medium text-stone-700 hover:bg-stone-100 transition shrink-0 cursor-pointer"
            >
              <RotateCcw size={15} />
              Đặt lại bộ lọc
            </button>
          )}
        </div>

        {/* Các nút lọc theo chủ đề */}
        <div className="flex flex-wrap gap-2">
          {visibleCategories.map((category) => {
            const active = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-green-950 text-amber-300 shadow-xs ring-1 ring-amber-400/40'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200/80'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                    active
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-stone-200/80 text-stone-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Thống kê kết quả & nút chuyển chế độ Grid / List */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className="text-lg font-bold text-green-950 flex items-center gap-2">
          <Music size={19} className="text-red-700" />
          Danh sách tác phẩm
        </h2>

        <div className="flex items-center gap-3">
          <span className="text-sm text-stone-600">
            Hiển thị <strong className="text-green-950">{filteredSongs.length}</strong> /{' '}
            {songs.length} bài hát
          </span>

          {/* Bộ chuyển đổi Lưới (Grid) / Danh sách (List) */}
          <div
            role="group"
            aria-label="Chế độ hiển thị danh sách"
            className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-1 shadow-2xs"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Xem dạng lưới"
              aria-label="Xem dạng lưới"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-green-950 text-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-green-950 hover:bg-stone-100'
              }`}
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline">Lưới</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Xem dạng danh sách"
              aria-label="Xem dạng danh sách"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-green-950 text-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-green-950 hover:bg-stone-100'
              }`}
            >
              <List size={14} />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nội dung bài hát hoặc trạng thái rỗng */}
      {filteredSongs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <Music size={22} />
          </div>
          <p className="text-stone-800 font-semibold mb-1">
            Không tìm thấy bài hát phù hợp
          </p>
          <p className="text-sm text-stone-500 mb-5">
            Thử đổi từ khóa tìm kiếm hoặc chọn lại chủ đề khác.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-900 text-amber-300 text-sm font-semibold hover:bg-green-800 transition cursor-pointer"
          >
            <RotateCcw size={15} />
            Xem tất cả bài hát
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* CHẾ ĐỘ LƯỚI (GRID) */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredSongs.map((song, index) => {
            const isCurrent = song.id === currentSongId;
            const isCurrentPlaying = isCurrent && isPlaying;

            return (
              <div
                key={song.id}
                className={`group flex flex-col justify-between rounded-2xl border overflow-hidden transition-all duration-200 ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-50 to-orange-50/40 border-red-700/80 shadow-md ring-1 ring-red-700/20'
                    : 'bg-white border-stone-200 hover:border-green-800/60 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="relative h-40 w-full bg-green-950 overflow-hidden">
                    <img
                      src={song.cover}
                      alt={song.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <span
                      className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-lg text-xs font-extrabold shadow-xs ${
                        isCurrent
                          ? 'bg-red-700 text-amber-200'
                          : 'bg-green-950/85 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      #{String(index + 1).padStart(2, '0')}
                    </span>

                    {song.duration && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-black/65 text-white backdrop-blur-xs">
                        <Clock size={11} className="text-amber-300" />
                        {song.duration}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectSong(song)}
                      aria-label={
                        isCurrentPlaying ? `Tạm dừng ${song.title}` : `Phát ${song.title}`
                      }
                      className={`absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition cursor-pointer ${
                        isCurrentPlaying
                          ? 'bg-red-700 text-white scale-105'
                          : 'bg-amber-400 hover:bg-amber-300 text-green-950'
                      }`}
                    >
                      {isCurrentPlaying ? (
                        <Pause size={18} className="fill-current" />
                      ) : (
                        <Play size={18} className="fill-current ml-0.5" />
                      )}
                    </button>

                    {isCurrentPlaying && (
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-700/95 text-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping" />
                        Đang phát
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <span className="inline-block px-2.5 py-0.5 text-[11px] rounded-full bg-green-900/10 text-green-950 font-semibold">
                      {song.category}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenDetail ? onOpenDetail(song) : onSelectSong(song)
                      }
                      className="font-bold text-stone-900 hover:text-red-700 line-clamp-2 text-left text-base leading-snug transition cursor-pointer block"
                    >
                      {song.title}
                    </button>

                    <p className="text-xs sm:text-sm text-stone-600 line-clamp-1">
                      {song.artist}
                      {song.year ? ` · ${song.year}` : ''}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                  {onOpenDetail ? (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(song)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:border-green-800 hover:text-green-950 text-xs font-semibold text-stone-700 transition cursor-pointer"
                    >
                      <FileText size={14} />
                      <span>Lời &amp; Tư liệu</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${
                      isCurrent
                        ? 'bg-red-700 hover:bg-red-800 text-white'
                        : 'bg-green-900 hover:bg-green-800 text-amber-300'
                    }`}
                  >
                    {isCurrentPlaying ? (
                      <>
                        <Pause size={14} className="fill-current" />
                        <span>Đang phát</span>
                      </>
                    ) : (
                      <>
                        <Play size={14} className="fill-current" />
                        <span>Phát</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CHẾ ĐỘ DANH SÁCH (LIST) */
        <div className="space-y-3">
          {filteredSongs.map((song, index) => {
            const isCurrent = song.id === currentSongId;
            const isCurrentPlaying = isCurrent && isPlaying;

            return (
              <div
                key={song.id}
                className={`group flex items-center justify-between gap-3 sm:gap-4 p-3 sm:p-3.5 rounded-2xl border transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-r from-amber-50 to-orange-50/50 border-red-700/70 shadow-sm'
                    : 'bg-white border-stone-200 hover:border-green-800/50 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <span
                    className={`w-7 text-center text-xs font-bold shrink-0 ${
                      isCurrent ? 'text-red-700' : 'text-stone-400'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    aria-label={
                      isCurrentPlaying ? `Tạm dừng ${song.title}` : `Phát ${song.title}`
                    }
                    className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 border border-stone-200 shadow-2xs cursor-pointer"
                  >
                    <img
                      src={song.cover}
                      alt={song.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      className={`absolute inset-0 flex items-center justify-center bg-black/45 text-amber-300 transition ${
                        isCurrentPlaying
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isCurrentPlaying ? (
                        <Pause size={20} />
                      ) : (
                        <Play size={20} className="ml-0.5" />
                      )}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDetail ? onOpenDetail(song) : onSelectSong(song)
                        }
                        className="font-bold text-stone-900 hover:text-red-700 truncate text-left text-sm sm:text-base transition cursor-pointer"
                      >
                        {song.title}
                      </button>

                      {isCurrentPlaying && (
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-700/10 text-red-700 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                          Đang phát
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-stone-600 truncate mt-0.5">
                      {song.artist}
                      {song.year ? ` · ${song.year}` : ''}
                    </p>

                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="inline-block px-2.5 py-0.5 text-[11px] sm:text-xs rounded-full bg-green-900/10 text-green-950 font-medium">
                        {song.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  {song.duration && (
                    <span className="text-xs sm:text-sm text-stone-500 font-medium hidden md:inline">
                      {song.duration}
                    </span>
                  )}

                  {onOpenDetail && (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(song)}
                      title="Xem hoàn cảnh sáng tác, ý nghĩa và lời bài hát"
                      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:border-green-800 hover:text-green-950 text-xs font-semibold text-stone-700 transition cursor-pointer"
                    >
                      <FileText size={14} />
                      <span>Lời &amp; Tư liệu</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shadow-2xs cursor-pointer ${
                      isCurrent
                        ? 'bg-red-700 hover:bg-red-800 text-white'
                        : 'bg-green-900 hover:bg-green-800 text-amber-300'
                    }`}
                  >
                    {isCurrentPlaying ? (
                      <>
                        <Pause size={15} />
                        <span>Đang phát</span>
                      </>
                    ) : (
                      <>
                        <Play size={15} className="fill-current" />
                        <span>Phát</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}