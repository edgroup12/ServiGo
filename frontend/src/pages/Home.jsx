import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Home as HomeIcon,
  Layers,
  Users,
  LayoutDashboard,
  LogIn,
  Globe,
  ArrowRight,
  Star,
  Droplet,
  Zap,
  ThermometerSnowflake,
  Paintbrush,
  Hammer,
  User,
  Search,
  Plus,
  X
} from 'lucide-react';
import api from '../services/api';
import TactileSwitch from '../components/TactileSwitch';
import AmbientBackground from '../components/AmbientBackground';
import { useLanguage } from '../context/LanguageContext';

const iconMap = {
  Droplet,
  Zap,
  ThermometerSnowflake,
  Paintbrush,
  Hammer,
  Sparkles
};

const Home = ({ currentUser, theme = 'dark', toggleTheme }) => {
  const { language, toggleLanguage, t, categoryLabel } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [featuredWorkers, setFeaturedWorkers] = useState([]);
  const [loading, setLoading] = useState({ categories: true, workers: true });
  const [errors, setErrors] = useState({ categories: '', workers: '' });
  const [retryKey, setRetryKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWorkerIndex, setActiveWorkerIndex] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const searchInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        if (!cancelled) {
          setCategories(Array.isArray(response.data) ? response.data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setCategories([]);
          setErrors(current => ({
            ...current,
            categories: error.response?.data?.message || 'Service categories could not be loaded.'
          }));
        }
      } finally {
        if (!cancelled) {
          setLoading(current => ({ ...current, categories: false }));
        }
      }
    };

    const fetchWorkers = async () => {
      try {
        const response = await api.get('/workers', { params: { limit: 6 } });
        const workers = response.data?.workers ?? response.data;
        if (!cancelled) {
          setFeaturedWorkers(Array.isArray(workers) ? workers : []);
        }
      } catch (error) {
        if (!cancelled) {
          setFeaturedWorkers([]);
          setErrors(current => ({
            ...current,
            workers: error.response?.data?.message || 'Top professionals could not be loaded.'
          }));
        }
      } finally {
        if (!cancelled) {
          setLoading(current => ({ ...current, workers: false }));
        }
      }
    };

    const timer = window.setTimeout(() => {
      setLoading({ categories: true, workers: true });
      setErrors({ categories: '', workers: '' });
      void Promise.all([fetchCategories(), fetchWorkers()]);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [retryKey]);

  const handleSearch = (e) => {
    e.preventDefault();
    const targetCategory = selectedCategoryId || 'all';
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/services/${targetCategory}?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(`/services/${targetCategory}`);
    }
  };

  const dashboardPath = currentUser
    ? currentUser.role === 'admin'
      ? '/admin-dashboard'
      : currentUser.role === 'worker'
        ? '/worker-dashboard'
        : '/customer-dashboard'
    : '/login';

  // Prioritize available workers at the front of the stack so the lime card reflects real availability
  const prioritizedWorkers = [...featuredWorkers].sort(
    (a, b) => Number(Boolean(b.isAvailable)) - Number(Boolean(a.isAvailable))
  );
  const stackWorkers = prioritizedWorkers.slice(0, 3);
  const rotatedWorkers = stackWorkers.length > 0
    ? [
        stackWorkers[(activeWorkerIndex + 2) % stackWorkers.length],
        stackWorkers[(activeWorkerIndex + 1) % stackWorkers.length],
        stackWorkers[activeWorkerIndex % stackWorkers.length]
      ].filter(Boolean)
    : [];

  const matrixItems = categories.slice(0, 6);
  const selectedCategoryObj = categories.find(c => c._id === selectedCategoryId) || null;
  const SelectedIcon = selectedCategoryObj ? (iconMap[selectedCategoryObj.icon] || Sparkles) : Sparkles;

  const activeCategoryStep = selectedCategoryId === 'all'
    ? 0
    : Math.max(0, matrixItems.findIndex(c => c._id === selectedCategoryId) + 1);
  const progressPct = Math.round(((activeCategoryStep + 1) / Math.max(matrixItems.length + 1, 2)) * 100);

  const avgRating = featuredWorkers.length > 0
    ? (
        featuredWorkers.reduce((sum, w) => sum + (Number(w.rating) || 0), 0)
        / featuredWorkers.length
      ).toFixed(1)
    : '4.9';

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden overflow-x-clip w-full bg-[var(--bento-frame-bg)] p-2.5 sm:p-3 lg:p-3.5 relative z-10 flex flex-col">
      <div className="flex-1 min-h-0 w-full grid grid-cols-1 lg:grid-cols-[64px_minmax(0,1fr)_340px] xl:grid-cols-[68px_minmax(0,1fr)_372px] gap-3 lg:gap-3.5">

        {/* ── LEFT LIQUID-GLASS VERTICAL PILL RAIL (ref 3) ── */}
        <aside
          className="anim-panel flex lg:flex-col items-center justify-between gap-2.5 lg:h-full shrink-0"
          style={{ '--delay': '40ms' }}
        >
          <Link
            to="/"
            aria-label="ServiGo Home"
            className="btn-liquid group w-12 h-12 lg:w-14 lg:h-14 rounded-full bento-rail-pill flex items-center justify-center text-[var(--bento-alabaster-strong)] shrink-0"
          >
            <Sparkles size={21} className="transition-transform duration-500 group-hover:rotate-90" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="bento-rail-pill rounded-full px-2 py-1.5 lg:px-1.5 lg:py-3 flex lg:flex-col items-center justify-between gap-1.5 sm:gap-2 lg:flex-1 lg:w-[58px] lg:min-h-0 overflow-x-auto hide-scrollbar"
          >
            <div className="flex lg:flex-col items-center gap-1.5 sm:gap-2 lg:gap-2.5">
              <Link to="/" title="Home" aria-label="Home" className="btn-liquid bento-rail-btn bento-rail-btn-active">
                <HomeIcon size={18} />
              </Link>
              <Link to="/services/all" title={t('workers')} aria-label={t('workers')} className="bento-rail-btn">
                <Users size={18} />
              </Link>
              <Link to={`/services/${selectedCategoryId || 'all'}`} title={t('categories')} aria-label={t('categories')} className="bento-rail-btn">
                <Layers size={18} />
              </Link>
              <button
                type="button"
                onClick={() => searchInputRef.current?.focus()}
                title={t('search')}
                aria-label={t('search')}
                className="bento-rail-btn"
              >
                <Search size={18} />
              </button>
              <Link to={dashboardPath} title={currentUser ? t('dashboard') : t('login')} aria-label={currentUser ? t('dashboard') : t('login')} className="bento-rail-btn">
                {currentUser ? <LayoutDashboard size={18} /> : <LogIn size={18} />}
              </Link>
              <button
                type="button"
                onClick={toggleLanguage}
                title={language === 'en' ? 'Switch to Bangla' : 'Switch to English'}
                aria-label={language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'}
                className="bento-rail-btn text-[10px] font-black"
              >
                {language === 'en' ? <Globe size={17} /> : 'EN'}
              </button>
            </div>

            <div className="hidden lg:flex flex-col items-center gap-3 mt-auto pt-3">
              <div className="w-6 h-px bg-[var(--bento-border)]" />
              <Link
                to={dashboardPath}
                title={currentUser ? currentUser.name : t('login')}
                aria-label={currentUser ? currentUser.name : t('login')}
                className="btn-liquid w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] flex items-center justify-center overflow-hidden shrink-0 border border-[var(--bento-border)]"
              >
                {currentUser?.photoUrl ? (
                  <img src={currentUser.photoUrl} alt={currentUser.name || 'User'} className="w-full h-full object-cover" />
                ) : (
                  <User size={18} />
                )}
              </Link>
            </div>

            <Link
              to={dashboardPath}
              title={currentUser ? currentUser.name : t('login')}
              aria-label={currentUser ? currentUser.name : t('login')}
              className="lg:hidden btn-liquid w-9 h-9 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] flex items-center justify-center overflow-hidden shrink-0 border border-[var(--bento-border)]"
            >
              {currentUser?.photoUrl ? (
                <img src={currentUser.photoUrl} alt={currentUser.name || 'User'} className="w-full h-full object-cover" />
              ) : (
                <User size={16} />
              )}
            </Link>
          </nav>
        </aside>

        {/* ── CENTER NOTCHED HERO STAGE (refs 2, 8, 10, 14) ── */}
        <section
          className="anim-panel bento-hero-surface h-full min-h-[540px] lg:min-h-0 flex flex-col justify-between overflow-visible"
          style={{ '--delay': '100ms' }}
        >
          {/* Upgraded ambient liquid-light orbs, rotating orbital rings, sheen & dual-phase halftone dot wave */}
          <AmbientBackground variant="hero" />

          {/* Top Bar inside Hero: Shimmer Wordmark + Tactile Amber Glass Switch (ref 1) */}
          <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 lg:pl-16 lg:pr-7 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-poppins text-xl font-black tracking-tight anim-shimmer-text">
                ServiGo
              </span>
              <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[var(--bento-border)] bg-black/20 backdrop-blur px-3 py-1">
                <span className="w-2 h-2 rounded-full bg-[#b8ff57] anim-pulse-lime" />
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                  {selectedCategoryObj ? categoryLabel(selectedCategoryObj) : t('allServices')}
                </span>
              </span>
            </div>

            {toggleTheme && (
              <div className="flex items-center gap-2.5">
                <span className="hidden md:inline text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {theme === 'dark' ? t('darkMode') : t('lightMode')}
                </span>
                <TactileSwitch
                  checked={theme === 'dark'}
                  onChange={toggleTheme}
                  labelOn="DK"
                  labelOff="LT"
                  ariaLabel={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                />
              </div>
            )}
          </div>

          {/* Left-Middle Concave Circular Notch Button (ref 9 beveled glass circle) */}
          <div className="bento-left-notch hidden lg:flex">
            <button
              type="button"
              onClick={() => navigate(`/services/${selectedCategoryId || 'all'}`)}
              title={t('seeAll')}
              aria-label="Explore all professionals"
              className="btn-liquid group w-11 h-11 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] flex items-center justify-center"
            >
              <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Focal Stage: Animated Split-Tone Headline + Liquid CTA + Trust Stats */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center px-6 py-4 sm:px-10 lg:pl-20 lg:pr-10">
            <div
              className="anim-pop anim-float w-16 h-16 sm:w-20 sm:h-20 rounded-[1.6rem] bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] flex items-center justify-center shadow-2xl mb-5 border border-white/40"
              style={{ '--delay': '180ms' }}
            >
              <SelectedIcon size={34} strokeWidth={1.75} />
            </div>

            <h1 className="font-poppins text-3xl sm:text-4xl xl:text-5xl 2xl:text-[3.5rem] font-black tracking-tight leading-[1.05] text-[var(--text-main)] max-w-2xl">
              <span className="anim-mask-line">
                <span className="anim-mask-inner" style={{ '--delay': '220ms' }}>
                  {t('heroTitle')}
                </span>
              </span>{' '}
              <span className="anim-mask-line">
                <span className="anim-mask-inner text-[var(--bento-ink-muted)]" style={{ '--delay': '340ms' }}>
                  {t('heroTitleTail')}
                </span>
              </span>
            </h1>

            <p
              className="anim-panel mt-3.5 text-sm sm:text-base font-medium text-[var(--text-secondary)] max-w-lg leading-relaxed"
              style={{ '--delay': '420ms' }}
            >
              {t('heroSubtitle')}
            </p>

            {/* Primary Liquid-Glass Buttons */}
            <div
              className="anim-panel mt-6 flex flex-wrap items-center justify-center gap-3"
              style={{ '--delay': '500ms' }}
            >
              <Link
                to={`/services/${selectedCategoryId || 'all'}`}
                className="btn-liquid group inline-flex items-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-7 py-3 text-xs font-black uppercase tracking-[0.16em]"
              >
                <span>{t('seeAll')}</span>
                <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to={dashboardPath}
                className="btn-liquid group inline-flex items-center gap-2 rounded-full border border-[var(--bento-border)] bg-[var(--glass-bg)] backdrop-blur-md text-[var(--text-main)] px-6 py-3 text-xs font-black uppercase tracking-[0.16em]"
              >
                <span>{currentUser ? t('dashboard') : t('login')}</span>
                <Sparkles size={13} className="text-[#b8ff57] transition-transform duration-300 group-hover:rotate-45" />
              </Link>
            </div>

            {/* Live Compact Metrics Strip (refs 4 & 11) */}
            <div
              className="anim-panel mt-6 inline-flex flex-wrap items-center justify-center gap-4 sm:gap-6 rounded-full border border-[var(--bento-border)] bg-black/20 backdrop-blur-md px-5 py-2"
              style={{ '--delay': '580ms' }}
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {stackWorkers.map((w) => (
                    <img
                      key={w._id}
                      src={w.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(w.name || 'P')}&background=23252c&color=f4f5f7`}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover border-2 border-[var(--bento-hero-subtle)]"
                    />
                  ))}
                </div>
                <span className="text-[11px] font-black text-[var(--text-main)]">
                  {featuredWorkers.length || 24}+ {t('pros')}
                </span>
              </div>
              <span className="hidden sm:block w-px h-3.5 bg-[var(--bento-border)]" />
              <span className="text-[11px] font-black text-[var(--text-main)]">
                {categories.length || 6} {t('categories')}
              </span>
              <span className="hidden sm:block w-px h-3.5 bg-[var(--bento-border)]" />
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#b8ff57]">
                <Star size={12} fill="currentColor" /> {avgRating}
              </span>
            </div>
          </div>

          {/* Bottom Row: Obsidian Floating Command Pill (ref 8) + Concave L-Cutout Progress Matrix (ref 11) */}
          <div className="relative z-10 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_392px] items-end gap-3 px-4 pb-4 xl:px-0 xl:pb-0 shrink-0">
            <div className="xl:pl-12 xl:pb-5 xl:pr-3 flex items-center gap-2.5">
              <form
                onSubmit={handleSearch}
                className="bento-command-bar flex-1 flex items-center gap-2 p-1.5 pl-2.5"
              >
                <button
                  type="submit"
                  aria-label={t('search')}
                  className="btn-liquid w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
                >
                  <Plus size={16} />
                </button>
                <label htmlFor="home-service-search" className="sr-only">{t('searchServicePlaceholder')}</label>
                <input
                  ref={searchInputRef}
                  id="home-service-search"
                  type="search"
                  placeholder={t('searchServicePlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-sm font-bold placeholder:opacity-55 outline-none"
                />
                {/* Subtle animated equalizer bars (ref 8 aesthetic) */}
                <span className="hidden sm:inline-flex items-center gap-0.5 pr-1 h-4" aria-hidden="true">
                  {[0, 120, 240, 360].map((delay, i) => (
                    <span
                      key={i}
                      className="w-0.5 rounded-full bg-[#b8ff57]"
                      style={{
                        height: i % 2 === 0 ? '10px' : '15px',
                        animation: `waveBar 1.2s ease-in-out ${delay}ms infinite`
                      }}
                    />
                  ))}
                </span>
                <button
                  type="submit"
                  className="btn-liquid inline-flex items-center gap-1 rounded-full px-3.5 sm:px-4 py-2 text-[10px] font-black uppercase tracking-wider leading-normal bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] shrink-0"
                >
                  {t('search')}
                </button>
              </form>

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="btn-liquid w-11 h-11 rounded-full bento-command-bar flex items-center justify-center shrink-0"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Bottom-Right Concave Cutout Holding Animated Matrix + Lime-Mint Progress Bar (ref 11) */}
            <div className="bento-matrix-cutout">
              <div className="bento-matrix-card p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex h-5 items-center rounded-full bg-[var(--bento-alabaster)] px-3 text-[9px] font-black uppercase tracking-[0.18em] text-[var(--bento-ink-dark)]">
                    {t('categories')}
                  </span>
                  <span className="text-[11px] font-black tabular-nums text-[var(--text-main)]">
                    {progressPct}%
                  </span>
                  {errors.categories && (
                    <button
                      type="button"
                      onClick={() => setRetryKey(k => k + 1)}
                      className="text-[10px] font-bold underline text-[var(--text-secondary)]"
                    >
                      Retry
                    </button>
                  )}
                </div>

                {loading.categories ? (
                  <div className="grid grid-cols-3 gap-2">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="h-8 rounded-full bg-white/10 animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId('all')}
                      className={`btn-liquid bento-chip px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide truncate ${selectedCategoryId === 'all' ? 'bento-chip-active' : ''}`}
                    >
                      {t('allServices')}
                    </button>
                    {matrixItems.map((cat) => {
                      const active = selectedCategoryId === cat._id;
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => setSelectedCategoryId(cat._id)}
                          onDoubleClick={() => navigate(`/services/${cat._id}`)}
                          className={`btn-liquid bento-chip px-2.5 py-1.5 text-[10px] font-bold truncate ${active ? 'bento-chip-active' : ''}`}
                          title={categoryLabel(cat)}
                        >
                          {categoryLabel(cat)}
                        </button>
                      );
                    })}
                    <Link
                      to={`/services/${selectedCategoryId || 'all'}`}
                      className="btn-liquid bento-chip bento-chip-active px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1"
                    >
                      {t('seeAll')} <ArrowRight size={11} />
                    </Link>
                    <Link
                      to={dashboardPath}
                      className="btn-liquid bento-chip bento-chip-active col-span-2 sm:col-span-1 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide flex items-center justify-center truncate"
                    >
                      {currentUser ? t('dashboard') : t('login')}
                    </Link>
                  </div>
                )}

                {/* Glowing Acid-Lime → Mint Progress Bar (ref 11) */}
                <div className="mt-3.5 h-2.5 rounded-full bg-white/10 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full progress-lime transition-all duration-500 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── RIGHT COLUMN: STATUS PILL + COMPACT STACKED DECK + FANNED DECK ── */}
        <aside className="flex flex-col gap-3 lg:gap-3.5 lg:h-full lg:min-h-0 overflow-x-clip">

          {/* Top Glass Pill Bar */}
          <div
            className="anim-panel bento-rail-pill rounded-full h-12 px-4 flex items-center justify-between gap-2 shrink-0"
            style={{ '--delay': '140ms' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#b8ff57] anim-pulse-lime shrink-0" />
              <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[var(--text-main)] truncate">
                {currentUser ? currentUser.name : t('liveBrand')}
              </span>
            </div>
            <Link
              to={dashboardPath}
              className="btn-liquid rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-3.5 py-1 text-[10px] font-black uppercase tracking-wider shrink-0"
            >
              {currentUser ? t('dashboard') : t('login')}
            </Link>
          </div>

          {/* 3-Layer Worker Stack Deck (Compact overlapping tabs behind front lime-lip card) */}
          <div
            className="anim-panel flex flex-col lg:flex-1 lg:min-h-0"
            style={{ '--delay': '220ms' }}
          >
            <div className="flex items-center justify-between px-1 mb-2 shrink-0">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {t('topRatedWorkers')}
              </span>
              {stackWorkers.length > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveWorkerIndex((i) => (i + 1) % stackWorkers.length)}
                  className="text-[10px] font-black uppercase tracking-wider text-[#b8ff57] hover:translate-x-0.5 transition-transform"
                >
                  {t('next')} →
                </button>
              )}
            </div>

            {loading.workers ? (
              <div className="min-h-[260px] lg:flex-1 rounded-[1.75rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] animate-pulse" />
            ) : errors.workers || rotatedWorkers.length === 0 ? (
              <div className="min-h-[260px] lg:flex-1 rounded-[1.75rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] p-5 flex flex-col items-center justify-center text-center">
                <Users size={28} className="text-[var(--text-muted)] mb-2" />
                <p className="text-xs font-bold text-[var(--text-secondary)]">
                  {errors.workers || 'No professionals available yet.'}
                </p>
                {errors.workers && (
                  <button
                    type="button"
                    onClick={() => setRetryKey(k => k + 1)}
                    className="btn-liquid mt-3 rounded-full bg-[var(--bento-alabaster)] text-[var(--bento-ink-dark)] px-4 py-1.5 text-[10px] font-black uppercase"
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col lg:flex-1 lg:justify-end">
                {rotatedWorkers.map((worker, layerIndex) => {
                  const isFront = layerIndex === rotatedWorkers.length - 1;
                  const isMid = layerIndex === rotatedWorkers.length - 2;

                  if (!isFront) {
                    return (
                      <div
                        key={worker._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          const nextIdx = stackWorkers.findIndex(w => w._id === worker._id);
                          if (nextIdx >= 0) setActiveWorkerIndex(nextIdx);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            const nextIdx = stackWorkers.findIndex(w => w._id === worker._id);
                            if (nextIdx >= 0) setActiveWorkerIndex(nextIdx);
                          }
                        }}
                        className={`bento-stack-card ${isMid ? 'bento-stack-card-mid z-20 -mt-5' : 'bento-stack-card-back z-10'} relative cursor-pointer px-4 py-3 h-[74px] shrink-0 hover:-translate-y-1`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[var(--text-main)] truncate">{worker.name}</p>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                              {categoryLabel(worker.category) || 'Professional'}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-[var(--text-main)] shrink-0">
                            <Star size={9} fill="currentColor" />
                            {Number.isFinite(Number(worker.rating)) ? Number(worker.rating).toFixed(1) : 'New'}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  /* Front Signature Card (ref 6: dark matte body + glowing acid-lime bottom lip) */
                  const priceLabel = Number.isFinite(Number(worker.pricePerHour))
                    ? `৳${Number(worker.pricePerHour).toLocaleString()}${t('perHr')}`
                    : t('askPrice');

                  return (
                    <div
                      key={worker._id}
                      className="bento-worker-lime-lip relative z-30 -mt-5 shrink-0 lg:flex-1 lg:min-h-[218px] flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1"
                    >
                      <div className="bento-worker-body flex-1 p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-65">
                          <span className="truncate">{categoryLabel(worker.category) || 'Professional'}</span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Star size={10} fill="currentColor" className="text-[#b8ff57]" />
                            {Number.isFinite(Number(worker.rating)) ? Number(worker.rating).toFixed(1) : 'New'}
                          </span>
                        </div>

                        <div className="flex flex-col gap-2.5 my-auto py-1">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={worker.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name || 'P')}&background=262830&color=f4f5f7`}
                              alt={worker.name || 'Professional'}
                              loading="lazy"
                              decoding="async"
                              className="w-12 h-12 rounded-2xl object-cover border border-white/15 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-base font-black truncate">{worker.name}</p>
                              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold opacity-75">
                                <span className={`w-2 h-2 rounded-full ${worker.isAvailable ? 'bg-[#b8ff57] anim-pulse-lime' : 'bg-white/30'}`} />
                                {worker.isAvailable ? t('availableForWork') : t('busyNow')}
                              </p>
                            </div>
                          </div>

                          {worker.bio && (
                            <p className="text-xs leading-relaxed opacity-65 line-clamp-2">
                              {worker.bio}
                            </p>
                          )}

                          {Array.isArray(worker.skills) && worker.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {worker.skills.slice(0, 3).map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[10px] font-bold opacity-85"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 mt-auto">
                          {worker.isAvailable ? (
                            <Link
                              to={`/book/${worker._id}`}
                              className="btn-liquid rounded-xl bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] py-2.5 text-center text-[11px] font-black uppercase tracking-wider"
                            >
                              {t('hireNow')}
                            </Link>
                          ) : (
                            <span className="rounded-xl bg-white/5 border border-white/10 py-2.5 text-center text-[11px] font-black uppercase tracking-wider opacity-55">
                              {t('currentlyBusy')}
                            </span>
                          )}
                          <Link
                            to={`/worker/${worker._id}`}
                            className="btn-liquid rounded-xl border border-white/15 bg-white/10 py-2.5 text-center text-[11px] font-black uppercase tracking-wider"
                          >
                            {t('profile')}
                          </Link>
                        </div>
                      </div>

                      <div className="px-4 py-2 flex items-center justify-between text-[10px] font-black tracking-wider shrink-0">
                        <span className="inline-flex items-center gap-1 uppercase">
                          <Zap size={12} /> {worker.isAvailable ? t('readyToBook') : t('currentlyBusy')}
                        </span>
                        <span>{priceLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom-Right Fanned Deck Card (generous bottom clearance so text never clips) */}
          <Link
            to={`/services/${selectedCategoryId || 'all'}`}
            className="anim-panel group relative h-[225px] lg:h-[225px] xl:h-[240px] rounded-[1.75rem] bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] p-4 overflow-hidden flex flex-col shrink-0"
            style={{ '--delay': '300ms' }}
          >
            <div className="relative z-20 flex items-center justify-between shrink-0">
              <span className="inline-flex h-5 items-center rounded-full bg-[var(--bento-alabaster)] px-3 text-[9px] font-black uppercase tracking-[0.18em] text-[var(--bento-ink-dark)]">
                {t('seeAll')}
              </span>
              <span className="btn-liquid w-8 h-8 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] flex items-center justify-center text-[var(--bento-alabaster)] group-hover:rotate-45 transition-transform duration-300">
                <Layers size={14} />
              </span>
            </div>

            <div className="relative flex-1 -mx-4 -mb-4 mt-2 overflow-hidden">
              <div className="bento-fan-card bg-[#2a2d36] -rotate-[18deg] group-hover:-rotate-[24deg]" />
              <div className="bento-fan-card bg-[#6d7280] -rotate-[9deg] group-hover:-rotate-[14deg]" />
              <div className="bento-fan-card bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-5 pt-4 pb-8 flex flex-col justify-between shadow-2xl -rotate-[1deg] group-hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] opacity-60">
                    {selectedCategoryObj ? categoryLabel(selectedCategoryObj) : (categories.length > 0 ? t('allServices') : t('categories'))}
                  </p>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#b8ff57]" />
                </div>
                <div className="flex items-end justify-between pr-1">
                  <span className="text-lg font-black leading-tight">
                    {categories.length || 6}+ {t('categories')}
                  </span>
                  <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </div>
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default Home;
