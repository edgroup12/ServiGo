import { Link, useNavigate } from 'react-router-dom';
import { User, LogOut, Globe, Sparkles } from 'lucide-react';
import api from '../services/api';
import TactileSwitch from './TactileSwitch';
import { useLanguage } from '../context/LanguageContext';

const Navbar = ({ currentUser, setCurrentUser, theme, toggleTheme }) => {
  const navigate = useNavigate();
  const { language, toggleLanguage, t } = useLanguage();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', null, { skipAuthRedirect: true });
    } catch {
      // Clear local session even if the network or token already failed.
    } finally {
      setCurrentUser(null);
      try {
        localStorage.removeItem('servigo_user');
      } catch {
        // Storage may be unavailable in private browsing modes.
      }
      navigate('/login');
    }
  };

  return (
    <nav className="premium-navbar text-[var(--text-main)] px-3 sm:px-4 py-3 sticky top-0 z-50 transition-colors duration-300">
      <div className="container mx-auto max-w-7xl flex justify-between items-center gap-3">
        <Link to="/" className="group inline-flex items-center gap-2.5 shrink-0">
          <span className="btn-liquid w-9 h-9 rounded-full bento-rail-pill flex items-center justify-center text-[var(--bento-alabaster-strong)]">
            <Sparkles size={16} className="transition-transform duration-500 group-hover:rotate-90" />
          </span>
          <span className="text-xl sm:text-2xl font-black font-poppins tracking-tight anim-shimmer-text">
            ServiGo
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={toggleLanguage}
            className="btn-liquid inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[var(--bento-surface)] border border-[var(--bento-border)] text-[11px] font-black text-[var(--text-secondary)] hover:text-[var(--text-main)]"
            title={language === 'en' ? 'Switch to Bangla' : 'Switch to English'}
            aria-label={language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'}
          >
            <Globe size={14} className="opacity-80" />
            <span>{language === 'en' ? 'বাং' : 'EN'}</span>
          </button>

          <TactileSwitch
            checked={theme === 'dark'}
            onChange={toggleTheme}
            labelOn="DK"
            labelOff="LT"
            ariaLabel={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          />

          {currentUser ? (
            <>
              <Link
                to={currentUser.role === 'admin' ? '/admin-dashboard' : (currentUser.role === 'worker' ? '/worker-dashboard' : '/customer-dashboard')}
                className="btn-liquid inline-flex items-center gap-2 h-9 pl-1 pr-1 md:pr-3.5 rounded-full bg-[var(--bento-surface)] border border-[var(--bento-border)] hover:border-[var(--bento-alabaster)] transition"
              >
                <div className="w-7 h-7 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] flex items-center justify-center overflow-hidden shrink-0">
                  {currentUser.photoUrl ? (
                    <img src={currentUser.photoUrl} alt={currentUser.name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <User size={14} />
                  )}
                </div>
                <span className="hidden md:inline text-xs font-bold text-[var(--text-main)] max-w-[140px] truncate">{currentUser.name || 'User'}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-liquid w-9 h-9 rounded-full bg-[var(--bento-surface)] border border-[var(--bento-border)] text-[var(--text-muted)] hover:text-red-400 hover:border-red-400/40 flex items-center justify-center transition"
                title={t('logout')}
                aria-label={t('logout')}
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="btn-liquid inline-flex items-center h-9 px-5 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] font-black text-[11px] uppercase tracking-[0.14em]"
            >
              {t('login')}
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
