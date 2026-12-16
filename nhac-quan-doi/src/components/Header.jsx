import React from 'react';
import {
  Star,
  ShieldCheck,
  UserCheck,
  LogIn,
  UserPlus,
  LogOut,
  Settings,
  ListMusic,
} from 'lucide-react';

export default function Header({
  totalSongs = 15,
  currentSong = null,
  selectedSong = null,
  isPlaying = false,
  isAdminOpen = false,
  isProfileOpen = false,
  isAdmin = false,
  currentUser = null,
  userRole = 'guest',
  dataSource = 'local',
  onBackToList,
  onOpenDetail,
  onOpenAdmin,
  onOpenProfile,
  onOpenAuth,
  onLogout,
}) {
  const effectiveRole = isAdmin ? 'admin' : userRole === 'user' ? 'user' : 'guest';
  const accountLabel =
    currentUser?.displayName ||
    currentUser?.email ||
    (effectiveRole === 'admin' ? 'Quản trị viên' : 'Người dùng');

  const hasSubView = Boolean(selectedSong || isAdminOpen || isProfileOpen);

  return (
    <header className="sticky top-0 z-30 bg-green-950 text-white border-b border-amber-400/35 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Logo & Thương hiệu */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="group flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-red-700 border border-amber-400/70 text-amber-300 flex items-center justify-center shadow-sm shrink-0 group-hover:scale-[1.03] transition-transform">
              <Star size={20} className="fill-amber-300 text-amber-300" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-amber-300 group-hover:text-amber-200 transition truncate">
                  Kho Nhạc Quân Đội
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-amber-100 border border-amber-400/25">
                  {totalSongs} bài quy định
                </span>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-900 text-emerald-300 border border-emerald-400/20">
                  {dataSource}
                </span>
              </div>

              <p className="text-[11px] text-green-100/75 truncate">
                {isProfileOpen
                  ? 'Thông tin tài khoản & bảo mật mật khẩu'
                  : isAdminOpen
                  ? 'Khu vực biên tập & quản trị dữ liệu'
                  : isPlaying && currentSong
                  ? `Đang phát: ${currentSong.title}`
                  : selectedSong
                  ? `Đang xem: ${selectedSong.title}`
                  : 'Tuyển tập ca khúc truyền thống & sinh hoạt đơn vị'}
              </p>
            </div>
          </button>
        </div>

        {/* Cụm điều hướng & tài khoản */}
        <div className="flex flex-wrap items-center gap-2">
          {hasSubView && (
            <button
              type="button"
              onClick={onBackToList}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs font-semibold transition cursor-pointer"
            >
              <ListMusic size={15} />
              <span>Danh sách</span>
            </button>
          )}

          {selectedSong && onOpenDetail && !isAdminOpen && !isProfileOpen && (
            <button
              type="button"
              onClick={() => onOpenDetail(selectedSong)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-semibold transition cursor-pointer"
            >
              <span>Chi tiết bài</span>
            </button>
          )}

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                isAdminOpen
                  ? 'bg-amber-400 text-green-950 ring-2 ring-red-600/60'
                  : 'bg-red-700 hover:bg-red-600 text-amber-200 border border-amber-400/40'
              }`}
            >
              <Settings size={15} />
              <span>{isAdminOpen ? 'Đang ở Quản trị' : 'Quản trị'}</span>
            </button>
          )}

          {currentUser ? (
            <div className="flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={onOpenProfile}
                title="Xem thông tin tài khoản & đổi mật khẩu"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer ${
                  isProfileOpen
                    ? 'bg-amber-400 text-green-950 border-amber-300 font-bold'
                    : 'bg-black/30 hover:bg-black/45 border-white/10 text-white'
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck
                    size={15}
                    className={isProfileOpen ? 'text-green-950' : 'text-amber-300'}
                  />
                ) : (
                  <UserCheck
                    size={15}
                    className={isProfileOpen ? 'text-green-950' : 'text-emerald-300'}
                  />
                )}
                <span className="max-w-[120px] sm:max-w-[150px] truncate font-medium">
                  {accountLabel}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                    isAdmin
                      ? 'bg-amber-400 text-green-950'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  }`}
                >
                  {isAdmin ? 'Admin' : 'User'}
                </span>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-red-700/80 text-stone-200 hover:text-white text-xs font-semibold transition cursor-pointer"
                >
                  <LogOut size={14} />
                  <span className="hidden md:inline">Đăng xuất</span>
                </button>
              )}
            </div>
          ) : (
            onOpenAuth && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs font-bold transition cursor-pointer"
                >
                  <LogIn size={14} />
                  <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-green-950 text-xs font-bold transition cursor-pointer"
                >
                  <UserPlus size={14} />
                  <span>Đăng ký</span>
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </header>
  );
}