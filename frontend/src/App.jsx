import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock, Home as HomeIcon, ArrowRight } from 'lucide-react';
import api from './services/api';
import Navbar from './components/Navbar';
import AmbientBackground from './components/AmbientBackground';
import ToastProvider from './components/Toast';
import LanguageProvider from './context/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';

// Lazy-loaded pages — each becomes its own JS chunk
const Home = lazy(() => import('./pages/Home'));
const WorkerList = lazy(() => import('./pages/WorkerList'));
const WorkerProfile = lazy(() => import('./pages/WorkerProfile'));
const Booking = lazy(() => import('./pages/Booking'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const WorkerDashboard = lazy(() => import('./pages/WorkerDashboard'));
const WorkerProfileSettings = lazy(() => import('./pages/WorkerProfileSettings'));
const CustomerProfileSettings = lazy(() => import('./pages/CustomerProfileSettings'));
const Register = lazy(() => import('./pages/Register'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const PaymentStatus = lazy(() => import('./components/PaymentStatus'));

// Fallback shown while lazy chunks are downloading
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[var(--bg-color)]">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-neon-blue/20 border-t-neon-blue rounded-full animate-spin" />
      <p className="text-white/30 text-[10px] font-black uppercase tracking-widest">Loading...</p>
    </div>
  </div>
);

const Login = ({ setCurrentUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password }, { skipAuthRedirect: true });
      const userData = { ...data.user, token: data.token };
      const requestedPath = location.state?.from?.pathname;
      setCurrentUser(userData);
      if (requestedPath) navigate(requestedPath, { replace: true });
      else if (userData.role === 'admin') navigate('/admin-dashboard', { replace: true });
      else navigate(userData.role === 'customer' ? '/customer-dashboard' : '/worker-dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-65px)] bg-[var(--bg-color)] flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <AmbientBackground variant="hero" />
      <div className="anim-panel auth-glass-card p-8 sm:p-10 w-full max-w-[420px] relative z-10 rounded-[2.25rem]">
        <div className="text-center mb-8">
          <div className="anim-pop w-14 h-14 rounded-2xl bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] flex items-center justify-center mx-auto mb-5 shadow-lg">
            <LogIn size={24} />
          </div>
          <h2 className="text-4xl font-black text-[var(--text-main)] mb-2 font-poppins tracking-tight">
            <span className="anim-mask-line"><span className="anim-mask-inner" style={{ '--delay': '80ms' }}>Welcome Back</span></span>
          </h2>
          <p className="text-[var(--text-muted)] font-bold text-xs tracking-wide">Sign in to your ServiGo account</p>
        </div>

        {error && (
          <div className="bg-red-500/15 border border-red-400/30 text-red-300 p-3.5 rounded-2xl mb-5 text-xs font-bold flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full pl-11 pr-4 py-4 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
              required
            />
          </div>

          <div className="relative group">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#60a5fa] transition-colors pointer-events-none" size={18} />
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full pl-11 pr-14 py-4 bg-[var(--glass-bg)] border border-[var(--glass-border)] rounded-full focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/60 outline-none transition-all text-sm text-[var(--text-main)] font-bold placeholder-[var(--text-muted)]"
              required
            />
            <button
              type="submit"
              disabled={loading}
              aria-label={loading ? 'Signing In...' : 'Sign In'}
              className="btn-liquid auth-arrow-btn group/arrow absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-60"
            >
              <ArrowRight size={18} className="transition-transform duration-200 group-hover/arrow:translate-x-0.5" />
            </button>
          </div>
          <div className="text-right pr-1">
            <Link to="/forgot-password" className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">Forgot password?</Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-liquid w-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] font-black py-3.5 rounded-full uppercase tracking-[0.18em] text-xs mt-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[var(--bento-border)] text-center">
          <p className="text-[var(--text-muted)] text-[11px] font-bold">
            New to ServiGo? <Link to="/register" className="text-[var(--text-main)] font-black hover:underline ml-1">Create Account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

const NotFound = () => (
  <section className="flex min-h-[70vh] items-center justify-center px-4 py-16 text-center">
    <div className="w-full max-w-lg rounded-[2rem] border border-[var(--glass-border)] bg-[var(--glass-bg)] p-8 shadow-2xl sm:p-10">
      <p className="text-sm font-black uppercase tracking-[0.3em] text-neon-blue">404</p>
      <h1 className="mt-3 text-3xl font-black text-[var(--text-main)] sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-sm font-medium leading-relaxed text-[var(--text-muted)]">
        The page may have moved or the address may be incorrect.
      </p>
      <Link
        to="/"
        className="mx-auto mt-7 flex min-h-12 w-fit items-center justify-center gap-2 rounded-2xl bg-gradient-primary px-6 py-3 text-sm font-black uppercase tracking-wider text-white"
      >
        <HomeIcon size={18} aria-hidden="true" />
        Back home
      </Link>
    </div>
  </section>
);

const AppContent = () => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('servigo_user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const location = useLocation();
  const hydratedRef = useRef(false);

  // Hydrate full profile fields from the server once on app load.
  useEffect(() => {
    if (hydratedRef.current || !currentUser?.token) return undefined;
    hydratedRef.current = true;
    let cancelled = false;

    api.get('/auth/me', { skipAuthRedirect: true })
      .then(({ data }) => {
        if (!cancelled && data?.user) {
          setCurrentUser((prev) => (prev?.token ? { ...prev, ...data.user, token: prev.token } : prev));
        }
      })
      .catch((error) => {
        if (!cancelled && error.response?.status === 401) {
          setCurrentUser(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.token]);

  // Persist preferences when storage is available (private modes can deny access).
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('servigo_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('servigo_user');
      }
    } catch {
      // The in-memory session remains usable for this tab.
    }
  }, [currentUser]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Theme still applies for this tab.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const isDashboard = location.pathname.includes('dashboard');
  const isHome = location.pathname === '/';

  return (
    <div className={`min-h-dvh overflow-x-clip transition-colors duration-300 ${theme === 'dark' ? 'bg-premium-radial' : ''}`} style={theme === 'light' ? { background: 'var(--bg-radial)', backgroundColor: 'var(--bg-color)' } : {}}>
      <div className="relative z-10 flex flex-col min-h-dvh">
        {!isDashboard && !isHome && <Navbar currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />}
        <main className="flex-grow flex flex-col">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home currentUser={currentUser} theme={theme} toggleTheme={toggleTheme} />} />
              <Route path="/login" element={<Login setCurrentUser={setCurrentUser} />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/services/:categoryId" element={<WorkerList />} />
              <Route path="/worker/:workerId" element={<WorkerProfile />} />
              <Route path="/book/:workerId" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['customer']}>
                  <Booking />
                </ProtectedRoute>
              )} />
              <Route path="/customer-dashboard" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['customer']}>
                  <CustomerDashboard currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/customer-dashboard/profile" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['customer']}>
                  <CustomerProfileSettings currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/customer-dashboard/*" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['customer']}>
                  <CustomerDashboard currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/worker-dashboard" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['worker']}>
                  <WorkerDashboard currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/worker-dashboard/profile" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['worker']}>
                  <WorkerProfileSettings currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/worker-dashboard/*" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['worker']}>
                  <WorkerDashboard currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/admin-dashboard" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['admin']}>
                  <AdminDashboard currentUser={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme} />
                </ProtectedRoute>
              )} />
              <Route path="/payment/:status" element={(
                <ProtectedRoute currentUser={currentUser} allowedRoles={['customer']}>
                  <PaymentStatus />
                </ProtectedRoute>
              )} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <Router>
        <LanguageProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </LanguageProvider>
      </Router>
    </ErrorBoundary>
  );
};

export default App;
