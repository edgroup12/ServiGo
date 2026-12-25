import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  Calendar,
  Users,
  Grid,
  Settings,
  LogOut,
  User
} from 'lucide-react';
import api from '../../services/api';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useLanguage } from '../../context/LanguageContext';

const DashboardLayout = ({ children, user, setCurrentUser, theme, toggleTheme, onSearch, searchPlaceholder }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSidebarOpen]);

  const dashboardPath = user?.role === 'admin'
    ? '/admin-dashboard'
    : user?.role === 'worker'
      ? '/worker-dashboard'
      : '/customer-dashboard';

  const profilePath = user?.role === 'worker'
    ? '/worker-dashboard/profile'
    : user?.role === 'customer'
      ? '/customer-dashboard/profile'
      : dashboardPath;

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', null, { skipAuthRedirect: true });
    } catch {
      // Clear local session even if request fails.
    } finally {
      if (setCurrentUser) setCurrentUser(null);
      try {
        localStorage.removeItem('servigo_user');
      } catch {
        // Ignore storage error.
      }
      navigate('/login');
    }
  };

  const scrollToBookings = () => {
    const targetId = user?.role === 'worker' ? 'incoming-requests' : 'recent-bookings';
    if (location.pathname === dashboardPath) {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`${dashboardPath}?section=${targetId}`);
    }
  };

  return (
    <div className="min-h-dvh w-full p-2.5 sm:p-3 lg:p-3.5 transition-colors duration-300 bg-[var(--bento-frame-bg)]">
      {/* Mobile Drawer Sidebar */}
      <Sidebar
        user={user}
        setCurrentUser={setCurrentUser}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        theme={theme}
      />

      <div className="relative z-10 w-full min-h-[calc(100dvh-1.25rem)] sm:min-h-[calc(100dvh-1.5rem)] lg:min-h-[calc(100dvh-1.75rem)] flex gap-3 lg:gap-3.5">
        {/* Desktop Floating Left Vertical Pill Rail */}
        <aside className="hidden lg:flex flex-col items-center justify-between gap-2.5 w-[64px] shrink-0 sticky top-3.5 h-[calc(100dvh-1.75rem)]">
          <Link
            to="/"
            aria-label="ServiGo Home"
            className="w-14 h-14 rounded-full bento-rail-pill flex items-center justify-center text-[var(--bento-alabaster-strong)] hover:scale-105 transition-transform shrink-0"
          >
            <Sparkles size={22} />
          </Link>

          <nav aria-label="Dashboard navigation" className="bento-rail-pill rounded-full px-2 py-4 flex-1 w-[60px] flex flex-col items-center justify-between">
            <div className="flex flex-col items-center gap-3">
              <Link
                to={dashboardPath}
                title={t('dashboard')}
                aria-label={t('dashboard')}
                className={`bento-rail-btn ${location.pathname === dashboardPath ? 'bento-rail-btn-active' : ''}`}
              >
                <LayoutDashboard size={18} />
              </Link>
              {user?.role !== 'admin' && (
                <button
                  type="button"
                  onClick={scrollToBookings}
                  title={t('bookings')}
                  aria-label={t('bookings')}
                  className="bento-rail-btn"
                >
                  <Calendar size={18} />
                </button>
              )}
              <Link
                to={user?.role === 'admin' ? `${dashboardPath}?tab=users` : '/services/all'}
                title={user?.role === 'admin' ? t('userManagement') : t('workers')}
                aria-label={user?.role === 'admin' ? t('userManagement') : t('workers')}
                className={`bento-rail-btn ${user?.role === 'admin' && location.search.includes('users') ? 'bento-rail-btn-active' : ''}`}
              >
                <Users size={18} />
              </Link>
              <Link
                to="/"
                title={t('categories')}
                aria-label={t('categories')}
                className="bento-rail-btn"
              >
                <Grid size={18} />
              </Link>
              {user?.role !== 'admin' && (
                <Link
                  to={profilePath}
                  title={t('profileSettings')}
                  aria-label={t('profileSettings')}
                  className={`bento-rail-btn ${location.pathname === profilePath ? 'bento-rail-btn-active' : ''}`}
                >
                  <Settings size={18} />
                </Link>
              )}
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleLogout}
                title={t('logout')}
                aria-label={t('logout')}
                className="bento-rail-btn hover:text-red-300"
              >
                <LogOut size={17} />
              </button>
              <Link
                to={profilePath}
                title={user?.name || 'Profile'}
                className="w-11 h-11 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] flex items-center justify-center overflow-hidden border border-[var(--bento-border)] hover:scale-105 transition-transform"
              >
                {user?.photoUrl ? (
                  <img src={user.photoUrl} alt={user.name || 'Profile'} className="w-full h-full object-cover" />
                ) : (
                  <User size={18} />
                )}
              </Link>
            </div>
          </nav>
        </aside>

        {/* Main Workspace Surface */}
        <div className="flex flex-col flex-1 min-w-0 gap-4 lg:gap-5">
          <Navbar
            user={user}
            theme={theme}
            toggleTheme={toggleTheme}
            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            onSearch={onSearch}
            searchPlaceholder={searchPlaceholder}
          />

          <main className="flex-grow min-w-0 w-full rounded-[1.75rem] bg-[var(--bento-hero-subtle)]/40 border border-[var(--bento-border)] p-4 sm:p-6 md:p-7">
            {children}
          </main>
        </div>
      </div>

      {/* Overlay for mobile drawer */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[45]"
          onClick={() => setIsSidebarOpen(false)}
          role="button"
          tabIndex={0}
          aria-label="Close navigation menu"
          onKeyDown={(event) => event.key === 'Escape' && setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
