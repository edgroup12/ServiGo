import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock, ArrowRight } from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';
import { useLanguage } from '../context/LanguageContext';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset your password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-65px)] bg-[var(--bg-color)] flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <AmbientBackground variant="hero" />

      <div className="anim-panel auth-glass-card w-full max-w-[420px] rounded-[2.25rem] p-8 sm:p-10 relative z-10">
        <div className="text-center mb-7">
          <div className="anim-pop w-14 h-14 rounded-2xl bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] flex items-center justify-center mx-auto mb-5 shadow-lg">
            <KeyRound size={24} />
          </div>
          <h1 className="font-poppins text-3xl font-black text-[var(--text-main)] tracking-tight">
            <span className="anim-mask-line">
              <span className="anim-mask-inner" style={{ '--delay': '80ms' }}>
                {t('createNewPassword')}
              </span>
            </span>
          </h1>
        </div>

        {!token && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/15 p-3.5 text-xs font-bold text-red-300">
            This reset link is invalid because it has no token.
          </div>
        )}
        {error && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/15 p-3.5 text-xs font-bold text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            ['reset-password-new', t('newPassword'), password, setPassword],
            ['reset-password-confirm', t('confirmPassword'), confirmPassword, setConfirmPassword]
          ].map(([id, placeholder, value, setter]) => (
            <div className="relative group" key={id}>
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
              <label htmlFor={id} className="sr-only">{placeholder}</label>
              <input
                id={id}
                name={id}
                type="password"
                value={value}
                onChange={(event) => setter(event.target.value)}
                placeholder={placeholder}
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] py-4 pl-11 pr-4 text-sm font-bold text-[var(--text-main)] placeholder-[var(--text-muted)] outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 transition-all"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={loading || !token}
            className="btn-liquid group w-full flex items-center justify-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] py-3.5 text-xs font-black uppercase tracking-[0.16em] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{loading ? '...' : t('resetPassword')}</span>
            {!loading && <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[var(--bento-border)] text-center">
          <Link to="/login" className="text-xs font-black text-[var(--text-main)] hover:underline">
            {t('backToSignIn')}
          </Link>
        </div>
      </div>
    </div>
  );
}
