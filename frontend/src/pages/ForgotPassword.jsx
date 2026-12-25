import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Mail, ArrowRight } from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to request a password reset.');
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
                Forgot password?
              </span>
            </span>
          </h1>
          <p className="mt-2 text-xs font-bold text-[var(--text-muted)]">
            Enter your account email to start a secure password reset.
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-2xl border border-[#b8ff57]/30 bg-[#b8ff57]/10 p-3.5 text-xs font-bold text-[#b8ff57]">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/15 p-3.5 text-xs font-bold text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="forgot-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-label="Email address"
              placeholder="Email address"
              autoComplete="email"
              required
              className="w-full rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] py-4 pl-11 pr-4 text-sm font-bold text-[var(--text-main)] placeholder-[var(--text-muted)] outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-liquid group w-full flex items-center justify-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] py-3.5 text-xs font-black uppercase tracking-[0.16em] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{loading ? 'Sending...' : 'Request reset'}</span>
            {!loading && <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[var(--bento-border)] text-center">
          <Link to="/login" className="text-xs font-black text-[var(--text-main)] hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
