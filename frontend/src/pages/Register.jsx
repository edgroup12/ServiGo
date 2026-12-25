import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Lock, Briefcase, ArrowRight, CheckCircle2, Phone, Grid, ChevronDown } from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';

export default function Register() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, categoryLabel } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    role: 'customer',
    category: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/categories')
      .then((res) => {
        if (!cancelled) setCategories(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'role' && value !== 'worker' ? { category: '' } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = form.role === 'worker'
        ? form
        : {
          name: form.name,
          phone: form.phone,
          email: form.email,
          password: form.password,
          role: form.role,
        };
      await api.post('/auth/register', payload);
      toast('Account Created Successfully', 'success');
      navigate('/login');
    } catch (err) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.response?.data?.errors && err.response.data.errors[0]?.msg);
      setError(serverMsg || err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-65px)] bg-[var(--bg-color)] flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <AmbientBackground variant="hero" />

      <div className="anim-panel auth-glass-card p-8 sm:p-10 w-full max-w-[440px] relative z-10 rounded-[2.25rem]">
        <div className="text-center mb-7">
          <div className="anim-pop w-14 h-14 rounded-2xl bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] flex items-center justify-center mx-auto mb-5 shadow-lg">
            <User size={24} />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[var(--text-main)] mb-2 font-poppins tracking-tight">
            <span className="anim-mask-line">
              <span className="anim-mask-inner" style={{ '--delay': '80ms' }}>
                Join ServiGo
              </span>
            </span>
          </h2>
          <p className="text-[var(--text-muted)] font-bold text-xs tracking-wide">
            Create your account in under a minute
          </p>
        </div>

        {error && (
          <div className="mb-5 bg-red-500/15 border border-red-400/30 text-red-300 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 size={16} className="rotate-180 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="relative group">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="register-name"
              type="text"
              name="name"
              autoComplete="name"
              aria-label="Full Name"
              placeholder="Full Name"
              onChange={handleChange}
              className="block w-full pl-11 pr-4 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
              required
            />
          </div>

          <div className="relative group">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="register-phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              aria-label="Phone Number"
              placeholder="Phone Number"
              onChange={handleChange}
              className="block w-full pl-11 pr-4 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
            />
          </div>

          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              aria-label="Email address"
              placeholder="Email address"
              onChange={handleChange}
              className="block w-full pl-11 pr-4 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
              required
            />
          </div>

          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              aria-label="Create Password"
              placeholder="Create Password"
              onChange={handleChange}
              className="block w-full pl-11 pr-4 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
              required
            />
          </div>

          <div className="relative group">
            <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <select
              id="register-role"
              name="role"
              aria-label="Account role"
              value={form.role}
              onChange={handleChange}
              className="block w-full pl-11 pr-10 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold appearance-none cursor-pointer"
            >
              <option value="customer">I want to hire services</option>
              <option value="worker">I want to provide services</option>
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={17} />
          </div>

          {form.role === 'worker' && (
            <div className="relative group">
              <Grid className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
              <select
                id="register-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                aria-label={t('serviceCategory')}
                className="block w-full pl-11 pr-10 py-3.5 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold appearance-none cursor-pointer"
              >
                <option value="">{t('selectCategory')}</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={17} />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-liquid group w-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] font-black py-3.5 rounded-full uppercase tracking-[0.16em] text-xs mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
            ) : (
              <>
                <span>Create Account</span>
                <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[var(--bento-border)] text-center">
          <p className="text-[var(--text-muted)] text-[11px] font-bold">
            Already have an account? <Link to="/login" className="text-[var(--text-main)] font-black hover:underline ml-1">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
