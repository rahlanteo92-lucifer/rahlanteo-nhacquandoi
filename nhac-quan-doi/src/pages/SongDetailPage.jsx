import React, { useState } from 'react';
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
} from 'lucide-react';

export default function SongDetailPage({
  song,
  isCurrentSong = false,
  isPlaying = false,
  onTogglePlay,
  onBack,
}) {
  const [copied, setCopied] = useState(false);
  const [fontSizeIndex, setFontSizeIndex] = useState(1); // 0: nhỏ, 1: vừa, 2: lớn

  const fontSizeClasses = [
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

  return (
    <section className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Thanh điều hướng trên cùng */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-green-950 hover:border-green-800 hover:bg-green-950 hover:text-amber-300 transition shadow-2xs"
        >
          <ArrowLeft
            size={17}
            className="transition-transform group-hover:-translate-x-0.5"
          />
          Danh sách 15 bài hát quy định
        </button>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
          <Sparkles size={14} className="text-amber-600" />
          Tư liệu sinh hoạt chính trị - văn hóa
        </span>
      </div>

      {/* HERO BANNER: Khối thông tin chính sang trọng */}
      <div className="relative overflow-hidden rounded-3xl bg-green-950 border border-amber-500/30 shadow-lg">
        {/* Lớp ảnh nền làm mờ tạo chiều sâu */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 scale-110 blur-xl pointer-events-none"
          style={{ backgroundImage: `url(${song.cover})` }}
        />
        {/* Lớp phủ gradient quân đội */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-950/95 via-green-900/90 to-stone-950/95 pointer-events-none" />

        {/* Họa tiết trang trí góc */}
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-red-600/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 md:p-10 flex flex-col md:flex-row gap-7 items-center md:items-stretch">
          {/* Khung ảnh bìa + Hiệu ứng đĩa than khi phát */}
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
              {/* Overlay nút play nhanh trên ảnh */}
              <button
                type="button"
                onClick={() => onTogglePlay(song)}
                aria-label={activePlaying ? 'Tạm dừng' : 'Phát bài hát'}
                className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-amber-300"
              >
                <div className="w-12 h-12 rounded-full bg-green-950/90 border border-amber-400 flex items-center justify-center shadow-lg">
                  {activePlaying ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
                </div>
              </button>
            </div>

            {/* Huy hiệu số thứ tự bài hát */}
            <div className="absolute -top-3 -left-3 w-9 h-9 rounded-xl bg-red-700 border-2 border-amber-300 text-amber-300 font-bold text-xs flex items-center justify-center shadow-md">
              #{String(song.id).padStart(2, '0')}
            </div>
          </div>

          {/* Thông tin chi tiết bên phải */}
          <div className="flex-1 min-w-0 flex flex-col justify-between text-center md:text-left space-y-4">
            <div className="space-y-3">
              {/* Badge thể loại & Trạng thái đang phát */}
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

              {/* Tên bài hát */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-snug">
                {song.title}
              </h1>

              {/* Metadata: Nhạc sĩ, Năm sáng tác, Thời lượng */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-sm text-stone-300 pt-1">
                <span className="inline-flex items-center gap-2">
                  <User size={15} className="text-amber-400 shrink-0" />
                  <span>
                    Tác giả: <strong className="text-white font-semibold">{song.artist}</strong>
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
                      Thời lượng: <strong className="text-white font-semibold">{song.duration}</strong>
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Nút hành động chính */}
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

      {/* NỘI DUNG CHÍNH: Hoàn cảnh sáng tác & Lời bài hát */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CỘT TRÁI (5 cột): Hoàn cảnh sáng tác dạng thẻ tư liệu lịch sử */}
        <article className="lg:col-span-5 bg-gradient-to-b from-amber-50 to-orange-50/40 rounded-3xl border border-amber-500/30 p-6 sm:p-7 shadow-xs relative overflow-hidden">
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-amber-500/20">
            <div className="w-9 h-9 rounded-xl bg-red-700 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
              <BookOpen size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-green-950">
                Hoàn cảnh sáng tác
              </h2>
              <p className="text-xs text-stone-500">Bối cảnh & giá trị lịch sử</p>
            </div>
          </div>

          <blockquote className="relative">
            <p className="text-sm sm:text-[15px] leading-7 text-stone-800 whitespace-pre-line">
              {song.history || 'Đang cập nhật tư liệu về hoàn cảnh sáng tác của bài hát.'}
            </p>
          </blockquote>

          {/* Chân thẻ trang trí */}
          <div className="mt-6 pt-4 border-t border-amber-500/15 flex items-center justify-between text-xs text-amber-900/70 font-medium">
            <span>15 Bài hát quy định</span>
            <span>★ QĐND Việt Nam</span>
          </div>
        </article>

        {/* CỘT PHẢI (7 cột): Lời bài hát với thanh công cụ hỗ trợ tập hát */}
        <article className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          {/* Header thẻ lời bài hát + Bộ công cụ */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-green-900 text-amber-300 flex items-center justify-center shadow-xs shrink-0">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-green-950">
                  Lời bài hát
                </h2>
                <p className="text-xs text-stone-500">
                  Văn bản chuẩn phục vụ sinh hoạt & tập hát
                </p>
              </div>
            </div>

            {/* Thanh công cụ: Phóng to/Thu nhỏ chữ & Copy */}
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setFontSizeIndex((prev) => Math.max(0, prev - 1))}
                  disabled={fontSizeIndex === 0}
                  title="Thu nhỏ cỡ chữ"
                  className="p-1.5 rounded-md text-stone-600 hover:bg-white hover:text-green-900 disabled:opacity-40 transition"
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
                  className="p-1.5 rounded-md text-stone-600 hover:bg-white hover:text-green-900 disabled:opacity-40 transition"
                >
                  <ZoomIn size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyLyrics}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-green-900 hover:text-amber-300 hover:border-green-900 text-xs font-medium text-stone-700 transition"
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

          {/* Khung hiển thị ca từ */}
          <div className="bg-stone-50/80 rounded-2xl p-5 sm:p-7 border border-stone-200/70">
            <div
              className={`${fontSizeClasses[fontSizeIndex]} text-stone-800 whitespace-pre-line font-normal tracking-normal transition-all`}
            >
              {song.lyrics || 'Lời bài hát đang được cập nhật.'}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}