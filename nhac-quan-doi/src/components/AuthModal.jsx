import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { X, Lock, Mail, User, LogIn, UserPlus } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase/config';
import { ensureUserProfile } from '../services/userRoleService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapAuthError(code, rawMessage = '') {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản.';
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/weak-password':
      return 'Mật khẩu cần ít nhất 6 ký tự.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu chưa chính xác.';
    case 'auth/configuration-not-found':
      return 'Chưa hoàn tất cấu hình Firebase Authentication trên Firebase Console.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập/đăng ký bằng Email & Mật khẩu chưa được bật trên Firebase Console.';
    case 'auth/too-many-requests':
      return 'Thao tác quá nhiều lần liên tiếp. Vui lòng thử lại sau ít phút.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng khi gọi máy chủ xác thực Firebase.';
    default:
      if (rawMessage.includes('API key not valid')) {
        return 'Khóa VITE_FIREBASE_API_KEY trong tệp .env không hợp lệ.';
      }
      return rawMessage
        ? `Không thể xác thực tài khoản (${code || 'auth/error'}): ${rawMessage}`
        : 'Không thể xác thực tài khoản. Vui lòng thử lại.';
  }
}

export default function AuthModal({
  isOpen,
  initialMode = 'login', // 'login' | 'register'
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const validateForm = () => {
    const cleanEmail = email.trim();
    const cleanName = displayName.trim();

    if (!isFirebaseConfigured || !auth) {
      return 'Firebase chưa được cấu hình đầy đủ trong tệp .env.';
    }

    if (!cleanEmail) {
      return 'Vui lòng nhập địa chỉ email.';
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return 'Định dạng email chưa hợp lệ (ví dụ: chien-si@donvi.vn).';
    }

    if (!password) {
      return 'Vui lòng nhập mật khẩu.';
    }

    if (password.length < 6) {
      return 'Mật khẩu phải có ít nhất 6 ký tự.';
    }

    if (mode === 'register' && cleanName.length > 0 && cleanName.length < 2) {
      return 'Họ tên / Đơn vị cần ít nhất 2 ký tự.';
    }

    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const validationError = validateForm();
    if (validationError) {
      console.warn('[AuthModal] Validation failed:', { mode, validationError });
      setErrorMsg(validationError);
      return;
    }

    const cleanEmail = email.trim();
    const cleanName = displayName.trim();

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        if (cleanName && cred.user) {
          try {
            await updateProfile(cred.user, { displayName: cleanName });
          } catch (profileErr) {
            console.warn('[AuthModal] updateProfile warning:', profileErr);
          }
        }

        try {
          await ensureUserProfile(cred.user, { displayName: cleanName });
        } catch (roleErr) {
          console.warn('[AuthModal] ensureUserProfile warning:', roleErr);
        }
      } else {
        const cred = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        try {
          await ensureUserProfile(cred.user);
        } catch (roleErr) {
          console.warn('[AuthModal] ensureUserProfile warning:', roleErr);
        }
      }

      setDisplayName('');
      setEmail('');
      setPassword('');
      if (typeof onSuccess === 'function') {
        onSuccess();
      }
      onClose();
    } catch (err) {
      console.error('[AuthModal] Auth error:', {
        mode,
        email: cleanEmail,
        code: err?.code,
        message: err?.message,
        raw: err,
      });
      setErrorMsg(mapAuthError(err?.code, err?.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-stone-200 shadow-2xl overflow-hidden">
        <div className="bg-green-950 px-6 py-5 text-white flex items-center justify-between border-b border-amber-400/30">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Kho Nhạc Quân Đội
            </p>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              {mode === 'login' ? 'Đăng nhập tài khoản' : 'Đăng ký tài khoản mới'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Chuyển tab Đăng nhập / Đăng ký */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-stone-100 border border-stone-200">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-green-950 text-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-green-950 text-amber-300 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-medium text-red-900">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Họ tên / Đơn vị
                </label>
                <div className="relative">
                  <User
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Nguyễn Văn A - Đại đội 1"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="quanly@donvi.vn"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-amber-200 text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer mt-2"
            >
              {mode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
              <span>
                {submitting
                  ? 'Đang xử lý...'
                  : mode === 'login'
                  ? 'Đăng nhập'
                  : 'Tạo tài khoản'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}