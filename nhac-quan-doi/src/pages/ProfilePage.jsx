import React, { useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowLeft,
  ShieldCheck,
  UserCheck,
  Mail,
  KeyRound,
  Save,
  CheckCircle2,
  AlertCircle,
  User,
  Lock,
  Calendar,
} from 'lucide-react';
import { auth } from '../firebase/config';
import { updateUserDisplayName } from '../services/userRoleService';

function mapPasswordError(code) {
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Mật khẩu hiện tại chưa chính xác.';
    case 'auth/weak-password':
      return 'Mật khẩu mới cần ít nhất 6 ký tự.';
    case 'auth/requires-recent-login':
      return 'Phiên đăng nhập đã lâu. Vui lòng đăng xuất và đăng nhập lại trước khi đổi mật khẩu.';
    case 'auth/too-many-requests':
      return 'Thao tác quá nhiều lần liên tiếp. Vui lòng thử lại sau ít phút.';
    default:
      return 'Không thể đổi mật khẩu lúc này. Vui lòng thử lại.';
  }
}

export default function ProfilePage({
  currentUser,
  userRole = 'user',
  onProfileUpdated,
  onBack,
}) {
  const isAdmin = userRole === 'admin';

  const [displayName, setDisplayName] = useState(
    currentUser?.displayName || ''
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState(null);

  if (!currentUser) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-10 text-center space-y-4">
        <p className="text-sm text-stone-600">
          Vui lòng đăng nhập để xem thông tin tài khoản.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-950 text-amber-300 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Quay lại danh sách</span>
        </button>
      </section>
    );
  }

  const createdDate = currentUser?.metadata?.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleDateString('vi-VN')
    : 'Không xác định';

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileStatus(null);
    const cleanName = displayName.trim();

    if (cleanName.length < 2) {
      setProfileStatus({
        type: 'error',
        text: 'Họ tên / Đơn vị cần ít nhất 2 ký tự.',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      if (auth?.currentUser) {
        await updateProfile(auth.currentUser, { displayName: cleanName });
      }
      await updateUserDisplayName(currentUser.uid, cleanName);

      setProfileStatus({
        type: 'success',
        text: 'Đã cập nhật họ tên / đơn vị thành công.',
      });
      if (typeof onProfileUpdated === 'function') {
        onProfileUpdated(cleanName);
      }
    } catch (err) {
      setProfileStatus({
        type: 'error',
        text: err?.message || 'Lỗi khi cập nhật thông tin tài khoản.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordStatus({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ các trường mật khẩu.',
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordStatus({
        type: 'error',
        text: 'Mật khẩu mới phải có ít nhất 6 ký tự.',
      });
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordStatus({
        type: 'error',
        text: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: 'error',
        text: 'Xác nhận mật khẩu mới chưa khớp.',
      });
      return;
    }

    const user = auth?.currentUser;
    if (!user || !user.email) {
      setPasswordStatus({
        type: 'error',
        text: 'Không xác định được phiên đăng nhập hiện tại.',
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        text: 'Đã đổi mật khẩu thành công!',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        text: mapPasswordError(err?.code),
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Banner thông tin tổng quan & Vai trò */}
      <div className="rounded-3xl bg-green-950 border border-amber-400/35 p-5 sm:p-7 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-red-700 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 shadow-sm">
            {isAdmin ? <ShieldCheck size={28} /> : <UserCheck size={28} />}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-amber-300 truncate">
                {currentUser.displayName || currentUser.email}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide ${
                  isAdmin
                    ? 'bg-amber-400 text-green-950'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                }`}
              >
                {isAdmin ? 'Quản trị viên (Admin)' : 'Thành viên (User)'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-green-100/80 truncate">
              {isAdmin
                ? 'Có quyền biên tập, thêm, sửa và xóa dữ liệu bài hát trên Cloud Firestore.'
                : 'Có quyền nghe nhạc, luyện hát Karaoke và tra cứu tư liệu 15 bài hát quy định.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 text-xs sm:text-sm font-semibold transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Về trang nghe nhạc</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Cột 1: Thông tin hồ sơ & Vai trò */}
        <form
          onSubmit={handleUpdateProfile}
          className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
            <div className="w-9 h-9 rounded-xl bg-green-950 text-amber-300 flex items-center justify-center">
              <User size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-green-950">
                Hồ sơ tài khoản
              </h2>
              <p className="text-xs text-stone-500">
                Thông tin định danh và phân quyền hệ thống
              </p>
            </div>
          </div>

          {profileStatus && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex items-start gap-2 text-xs font-medium ${
                profileStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              {profileStatus.type === 'success' ? (
                <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={16} className="text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{profileStatus.text}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Họ tên / Đơn vị
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="VD: Nguyễn Văn A - Đại đội 1"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Email đăng nhập
            </label>
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-600">
              <Mail size={15} className="text-stone-400 shrink-0" />
              <span className="truncate">{currentUser.email}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <p className="text-[11px] font-semibold text-stone-500">
                Vai trò hiện tại
              </p>
              <p className="text-xs font-extrabold text-green-950 mt-1">
                {isAdmin ? 'Admin (Quản trị)' : 'User (Người dùng)'}
              </p>
            </div>

            <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3">
              <p className="text-[11px] font-semibold text-stone-500 flex items-center gap-1">
                <Calendar size={12} />
                <span>Ngày tạo</span>
              </p>
              <p className="text-xs font-extrabold text-stone-800 mt-1">
                {createdDate}
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="w-full py-2.5 rounded-xl bg-green-950 hover:bg-green-900 disabled:opacity-50 text-amber-300 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Save size={16} />
            <span>{isSavingProfile ? 'Đang lưu...' : 'Cập nhật hồ sơ'}</span>
          </button>
        </form>

        {/* Cột 2: Đổi mật khẩu */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
            <div className="w-9 h-9 rounded-xl bg-red-700 text-amber-200 flex items-center justify-center">
              <KeyRound size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-green-950">
                Đổi mật khẩu
              </h2>
              <p className="text-xs text-stone-500">
                Xác thực mật khẩu cũ trước khi cập nhật mật khẩu mới
              </p>
            </div>
          </div>

          {passwordStatus && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex items-start gap-2 text-xs font-medium ${
                passwordStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              {passwordStatus.type === 'success' ? (
                <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={16} className="text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{passwordStatus.text}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang sử dụng"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Mật khẩu mới (tối thiểu 6 ký tự)
            </label>
            <div className="relative">
              <KeyRound
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Xác nhận mật khẩu mới
            </label>
            <div className="relative">
              <KeyRound
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isChangingPassword}
            className="w-full py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-amber-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            <KeyRound size={16} />
            <span>
              {isChangingPassword ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
            </span>
          </button>
        </form>
      </div>
    </section>
  );
}