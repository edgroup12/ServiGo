import { useState, useEffect, useCallback } from 'react';
import { Search, Bell, ChevronDown, User, MoreVertical, LayoutDashboard, Settings, Globe, Sun, Moon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NotificationCenter from './NotificationCenter';
import api from '../../services/api';
import { useToast } from '../Toast';
import { useLanguage } from '../../context/LanguageContext';
import useNotificationSocket from '../../hooks/useNotificationSocket';

const Navbar = ({ user, theme, toggleTheme, toggleSidebar, onSearch, searchPlaceholder = 'Search dashboard...' }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { language, toggleLanguage, t } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestNotification, setLatestNotification] = useState(null);

  const handleIncomingNotification = useCallback((notification) => {
    setUnreadCount((count) => count + 1);
    setLatestNotification(notification);
    if (notification?.title) {
      toast(notification.title, 'info');
    }
  }, [toast]);

  useNotificationSocket({
    userId: user?._id,
    onNotification: handleIncomingNotification,
  });

  const dashboardPath = user?.role === 'admin'
    ? '/admin-dashboard'
    : user?.role === 'worker'
      ? '/worker-dashboard'
      : '/customer-dashboard';
  const profilePath = user?.role === 'worker'
    ? '/worker-dashboard/profile'
    : user?.role === 'customer'
      ? '/customer-dashboard/profile'
      : null;

  const handleSearch = (event) => {
    event.preventDefault();
    onSearch?.(searchQuery.trim());
  };

  const navigateFromProfile = (path) => {
    setShowProfileMenu(false);
    navigate(path);
  };

  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (!user || !user._id) return;
      try {
        const res = await api.get(`/notifications/${user._id}`);
        setUnreadCount(res.data.filter(n => !n.isRead).length);
      } catch (error) {
        console.error('Error fetching unread count:', error);
      }
    };

    fetchUnreadCount();

  }, [user]);

  return (
    <nav className="bento-rail-pill rounded-full h-16 flex items-center justify-between px-3 sm:px-5 sticky top-3 z-40 transition-all duration-300">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4 flex-1">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-2.5 bg-[var(--bento-surface)] border border-[var(--bento-border)] rounded-full text-[var(--text-main)] hover:opacity-90 transition-all active:scale-95"
          aria-label="Open navigation menu"
        >
          <MoreVertical size={18} />
        </button>
        <form onSubmit={handleSearch} className="relative w-full max-w-md group hidden md:block" role="search">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--bento-ink-dark)] opacity-60 pointer-events-none" size={16} />
          <input
            id="dashboard-search"
            name="dashboard-search"
            type="search"
            value={searchQuery}
            onChange={(event) => {
              const value = event.target.value;
              setSearchQuery(value);
              if (!value) onSearch?.('');
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-full bg-[var(--bento-alabaster)] pl-11 pr-4 py-2 text-sm font-bold text-[var(--bento-ink-dark)] placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {toggleTheme && (
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-full bg-[var(--bento-surface)] border border-[var(--bento-border)] text-[var(--text-main)] hover:opacity-90 transition-all active:scale-95"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        )}
        <button
          type="button"
          onClick={toggleLanguage}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-[var(--bento-surface)] border border-[var(--bento-border)] rounded-full text-xs font-black text-[var(--text-main)] hover:opacity-90 transition-all active:scale-95"
          title={language === 'en' ? 'Switch to Bangla' : 'Switch to English'}
          aria-label={language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'}
        >
          <Globe size={14} />
          <span>{language === 'en' ? 'বাং' : 'EN'}</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(current => !current)}
            className="relative p-2.5 bg-[var(--bento-surface)] border border-[var(--bento-border)] rounded-full text-[var(--text-main)] hover:opacity-90 transition-all active:scale-95"
            aria-label="Open notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] rounded-full text-[10px] font-black flex items-center justify-center shadow">
                {unreadCount}
              </span>
            )}
          </button>
          {showNotifications && (
            <NotificationCenter
              currentUser={user}
              onClose={() => setShowNotifications(false)}
              onUnreadCountChange={setUnreadCount}
              incomingNotification={latestNotification}
            />
          )}
        </div>

        <div className="hidden sm:block h-8 w-px bg-white/10 mx-1 lg:mx-2"></div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowProfileMenu(current => !current)}
            className="flex items-center gap-3 pl-2 pr-1 py-1 rounded-2xl hover:bg-[var(--glass-bg)] cursor-pointer transition-all group hover:scale-[1.02]"
            aria-label="Open profile menu"
            aria-expanded={showProfileMenu}
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-white tracking-wide">{user?.name || 'User'}</p>
              <p className="text-[10px] font-bold text-neon-blue uppercase tracking-widest">{user?.role || 'User'}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[var(--bento-alabaster)] border border-[var(--bento-border)] flex items-center justify-center text-[var(--bento-ink-dark)] overflow-hidden font-black">
              {user?.photoUrl ? (
                <img src={user.photoUrl} alt={user.name || 'User'} className="w-full h-full object-cover" />
              ) : user?.name ? (
                user.name.charAt(0)
              ) : (
                <User size={20} />
              )}
            </div>
            <ChevronDown size={16} className={`hidden sm:block text-white/60 group-hover:text-white transition-all ${showProfileMenu ? 'rotate-180' : ''}`} />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 top-full mt-3 w-56 overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-[0_20px_60px_rgba(0,0,0,0.55)] z-[100]">
              <button
                type="button"
                onClick={() => navigateFromProfile(dashboardPath)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-bold text-slate-200 hover:bg-white/10"
              >
                <LayoutDashboard size={16} className="text-neon-blue" />
                {t('dashboard')}
              </button>
              {profilePath && (
                <button
                  type="button"
                  onClick={() => navigateFromProfile(profilePath)}
                  className="flex w-full items-center gap-3 border-t border-slate-800 px-4 py-3 text-left text-sm font-bold text-slate-200 hover:bg-white/10"
                >
                  <Settings size={16} className="text-neon-purple" />
                  {t('profileSettings')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
