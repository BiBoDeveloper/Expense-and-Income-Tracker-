import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth } from '../firebase';
import { Mail, Lock, Sparkles, UserCheck, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface AuthViewProps {
  onSuccess: () => void;
}

export default function AuthView({ onSuccess }: AuthViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<React.ReactNode>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onSuccess();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <div className="space-y-2">
            <p className="font-semibold">ການເຂົ້າສູ່ລະບົບດ້ວຍ ອີເມວ/ລະຫັດຜ່ານ ແມ່ນຖືກປິດໃຊ້ງານຢູ່ໃນໂຄງການ Firebase ຂອງທ່ານ.</p>
            <p className="text-xs text-red-500/90 leading-relaxed">
              ວິທີແກ້ໄຂ: ໄປທີ່ <span className="font-semibold underline">Firebase Console &gt; Authentication &gt; Sign-in method</span> ແລ້ວເປີດໃຊ້ງານ "Email/Password".
            </p>
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 p-1.5 rounded mt-1">
              💡 ຄຳແນະນຳ: ເຂົ້າສູ່ລະບົບທັນທີດ້ວຍປຸ່ມ Google ດ້ານລຸ່ມນີ້!
            </p>
          </div>
        );
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('ອີເມວ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('ອີເມວນີ້ໄດ້ຮັບການລົງທະບຽນແລ້ວ.');
      } else if (err.code === 'auth/weak-password') {
        setError('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ.');
      } else {
        setError(err.message || 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      onSuccess();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <div className="space-y-1">
            <p className="font-semibold">ການເຂົ້າສູ່ລະບົບດ້ວຍ Google ຍັງບໍ່ທັນໄດ້ເປີດໃຊ້ງານ.</p>
            <p className="text-xs">ໄປທີ່ Firebase Console ຂອງທ່ານພາຍໃຕ້ Authentication &gt; Sign-in method ເພື່ອເປີດໃຊ້ງານ.</p>
          </div>
        );
      } else {
        setError(err.message || 'ບໍ່ສາມາດເຂົ້າສູ່ລະບົບດ້ວຍ Google ໄດ້.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInAnonymously(auth);
      onSuccess();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <div className="space-y-2">
            <p className="font-semibold">ໂໝດທົດລອງ (Anonymous Auth) ແມ່ນຖືກປິດໃຊ້ງານຢູ່ໃນຂະນະນີ້.</p>
            <p className="text-xs text-red-500/90 leading-relaxed">
              ວິທີເປີດໃຊ້: ໄປທີ່ <span className="font-semibold underline">Firebase Console &gt; Authentication &gt; Sign-in method</span>, ແລ້ວເປີດໃຊ້ງານ "Anonymous" (ບໍ່ລະບຸຕົວຕົນ).
            </p>
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 p-1.5 rounded mt-1">
              💡 ຄຳແນະນຳ: ຄລິກປຸ່ມເຂົ້າສູ່ລະບົບດ້ວຍ Google ດ້ານລຸ່ມນີ້!
            </p>
          </div>
        );
      } else {
        setError('ບໍ່ສາມາດເລີ່ມໂໝດທົດລອງໄດ້. ກະລຸນາລອງເຂົ້າສູ່ລະບົບດ້ວຍ Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12" id="auth-container">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-sm border border-gray-100"
        id="auth-card"
      >
        <div className="text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-sm shadow-emerald-200">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-gray-900 font-sans">
            WealthWise
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            ຕິດຕາມລາຍຮັບ, ບັນທຶກລາຍຈ່າຍ, ແລະ ຮັກສາສຸຂະພາບທາງການເງິນຂອງທ່ານ
          </p>
        </div>

        {/* Google Sign-In Button on top for immediate access */}
        <div className="space-y-2" id="google-auth-section">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors shadow-xs"
            id="auth-google-btn"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>ເຊື່ອມຕໍ່ທັນທີດ້ວຍ Google</span>
          </button>
        </div>

        <div className="relative flex items-center justify-center my-2" id="auth-or-divider">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100" />
          </div>
          <span className="relative bg-white px-3 text-xs text-gray-400 uppercase tracking-widest font-mono">ຫຼື ໃຊ້ລະຫັດຜ່ານ</span>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-gray-100 p-1 rounded-lg" id="auth-tabs">
          <button
            onClick={() => { setIsLogin(true); setError(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              isLogin ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
            }`}
            id="login-tab-btn"
          >
            ເຂົ້າສູ່ລະບົບ
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(''); }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              !isLogin ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
            }`}
            id="register-tab-btn"
          >
            ສ້າງບັນຊີ
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2.5" id="auth-error">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
            <div className="flex-1 text-xs leading-relaxed">{error}</div>
          </div>
        )}

        <form className="mt-4 space-y-4" onSubmit={handleSubmit} id="auth-form">
          <div className="space-y-3.5 rounded-md">
            <div>
              <label htmlFor="email-address" className="block text-xs font-semibold text-gray-500 mb-1">
                ທີ່ຢູ່ອີເມວ
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-xs"
                  placeholder="name@example.com"
                />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-gray-500 mb-1">
                ລະຫັດຜ່ານ
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-xs"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-xs font-bold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-colors"
              id="auth-submit-btn"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isLogin ? (
                'ເຂົ້າສູ່ລະບົບດ້ວຍອີເມວ'
              ) : (
                'ສ້າງບັນຊີດ້ວຍອີເມວ'
              )}
            </button>
          </div>
        </form>

        <div className="relative my-4" id="auth-divider">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-2 text-gray-400">ໂໝດທົດລອງລະບົບ</span>
          </div>
        </div>

        <div>
          <button
            onClick={handleGuestLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 bg-white hover:bg-gray-50 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
            id="auth-guest-btn"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>ລອງໃຊ້ໂໝດທົດລອງ (Guest)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

