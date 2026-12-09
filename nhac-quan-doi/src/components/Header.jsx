import React from 'react';
import { ListMusic, Radio, ChevronRight, Disc3 } from 'lucide-react';

export default function Header({
  totalSongs = 15,
  currentSong,
  selectedSong,
  isPlaying = false,
  onBackToList,
  onOpenDetail,
}) {
  const isSelectedCurrentlyPlaying =
    Boolean(selectedSong) && currentSong?.id === selectedSong.id && isPlaying;

  return (
    <header className="sticky top-0 z-30 bg-green-950/95 backdrop-blur-md text-amber-50 border-b-4 border-red-700 shadow-lg overflow-hidden">
      {/* Dải ánh sáng trang trí nền */}
      <div className="pointer-events-none absolute -top-20 left-1/4 w-72 h-40 rounded-full bg-amber-400/12 blur-3xl transition-opacity duration-500" />
      <div className="pointer-events-none absolute -bottom-20 right-10 w-64 h-40 rounded-full bg-red-600/15 blur-3xl" />

      {/* Viền sáng mảnh chạy dọc mép trên */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/50 to-transparent" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        {/* Cụm Logo & Thương hiệu bên trái */}
        <button
          type="button"
          onClick={onBackToList}
          className="group flex items-center gap-3.5 text-left cursor-pointer focus:outline-none"
        >
          {/* Huy hiệu ngôi sao vàng kèm vệt sáng quét chéo */}
          <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-red-700 to-red-900 border-2 border-amber-400/80 shadow-md flex items-center justify-center shrink-0 overflow-hidden transition-all duration-300 group-hover:scale-105 group-hover:border-amber-300 group-hover:shadow-amber-400/20 group-hover:shadow-lg">
            <span className="pointer-events-none absolute inset-y-0 w-7 bg-white/30 blur-[2px] badge-sheen-effect" />
            <svg
              viewBox="0 0 24 24"
              className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 text-amber-300 fill-current drop-shadow-xs transition-transform duration-300 group-hover:rotate-12"
              aria-hidden="true"
            >
              <path d="M12 2.2l2.9 6.26 6.85.84-5.05 4.72 1.32 6.78L12 17.46 5.98 20.8l1.32-6.78-5.05-4.72 6.85-.84L12 2.2z" />
            </svg>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-green-950 transition-colors ${
                isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
              }`}
            />
          </div>

          <div>
            <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300/90 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-amber-200">
              Âm nhạc truyền thống cách mạng
            </span>

            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-shimmer-gold select-none">
              Kho Nhạc Quân Đội
            </h1>

            <p className="hidden sm:block text-xs text-green-100/80 mt-0.5 tracking-wide transition-colors duration-300 group-hover:text-green-100">
              15 bài hát quy định · Lời ca · Hoàn cảnh sáng tác &amp; Tư liệu lịch sử
            </p>
          </div>
        </button>

        {/* Cụm trạng thái phát & điều hướng nhanh bên phải */}
        <div className="flex items-center gap-2.5 ml-auto">
          {/* Pill hiển thị bài đang phát */}
          {currentSong && (
            <button
              type="button"
              onClick={() => onOpenDetail && onOpenDetail(currentSong)}
              title="Mở lời bài hát và tư liệu của bài đang phát"
              className={`hidden md:flex items-center gap-2.5 max-w-[240px] px-3 py-1.5 rounded-xl border transition-all duration-300 cursor-pointer text-left hover:-translate-y-0.5 ${
                isPlaying
                  ? 'bg-green-900/60 hover:bg-green-900/80 border-amber-400/45 shadow-sm shadow-amber-400/10'
                  : 'bg-black/30 hover:bg-black/45 border-amber-400/20'
              }`}
            >
              <span className="flex items-end gap-[3px] h-3.5 shrink-0" aria-hidden="true">
                <span
                  className={`w-[3px] h-3.5 bg-amber-400 rounded-full ${
                    isPlaying ? 'eq-bar-1' : 'scale-y-35 opacity-60'
                  }`}
                />
                <span
                  className={`w-[3px] h-3.5 bg-red-500 rounded-full ${
                    isPlaying ? 'eq-bar-2' : 'scale-y-60 opacity-75'
                  }`}
                />
                <span
                  className={`w-[3px] h-3.5 bg-amber-300 rounded-full ${
                    isPlaying ? 'eq-bar-3' : 'scale-y-40 opacity-60'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-amber-300/85 font-semibold leading-none">
                  {isPlaying ? 'Đang phát' : 'Sẵn sàng phát'}
                </div>
                <div
                  className={`text-xs font-bold truncate mt-0.5 ${
                    isPlaying ? 'text-amber-300 text-playing-glow' : 'text-white'
                  }`}
                >
                  {currentSong.title}
                </div>
              </div>
            </button>
          )}

          {/* Nút chuyển nhanh về danh sách hoặc hiển thị số lượng bài */}
          {selectedSong ? (
            <button
              type="button"
              onClick={onBackToList}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-green-950 text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
            >
              <ListMusic size={16} />
              <span>Danh sách {totalSongs} bài</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs font-semibold text-amber-200 transition-colors hover:bg-white/15">
              <Radio
                size={14}
                className={isPlaying ? 'text-emerald-400 animate-pulse' : 'text-red-400'}
              />
              <span>{totalSongs} tác phẩm</span>
            </div>
          )}
        </div>
      </div>

      {/* Thanh breadcrumb phụ khi đang xem chi tiết một bài hát */}
      {selectedSong && (
        <div className="bg-black/25 border-t border-white/10">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-2 text-xs text-stone-300 overflow-hidden">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onBackToList}
                className="hover:text-amber-300 transition shrink-0 cursor-pointer"
              >
                Danh sách bài hát
              </button>
              <ChevronRight size={13} className="text-stone-500 shrink-0" />
              <span
                className={`font-semibold truncate ${
                  isSelectedCurrentlyPlaying
                    ? 'text-amber-300 text-playing-glow'
                    : 'text-amber-300'
                }`}
              >
                {selectedSong.title}
              </span>
            </div>

            {isSelectedCurrentlyPlaying && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 shrink-0">
                <Disc3 size={13} className="animate-spin text-red-400" />
                Đang phát
              </span>
            )}
          </div>
        </div>
      )}
    </header>
  );
}