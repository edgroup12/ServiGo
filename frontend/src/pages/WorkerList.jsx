import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Star, MapPin, Filter, Search, ChevronLeft, ArrowRight, Zap, X } from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';
import { EmptyState, ErrorState, LoadingState } from '../components/AsyncState';
import { useLanguage } from '../context/LanguageContext';

const WorkerList = () => {
  const { t, categoryLabel } = useLanguage();
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchFromUrl = searchParams.get('search') || '';

  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState(searchFromUrl);
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Filter States
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (minPrice !== '' ? 1 : 0) +
    (maxPrice !== '' ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (onlyAvailable ? 1 : 0);

  const fetchWorkers = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        limit: 12,
        ...(categoryId && categoryId !== 'all' ? { category: categoryId } : {}),
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(minPrice !== '' ? { minPrice } : {}),
        ...(maxPrice !== '' ? { maxPrice } : {}),
        ...(minRating > 0 ? { minRating } : {}),
        ...(onlyAvailable ? { available: true } : {})
      };

      const catRes = await api.get('/categories', { signal }).catch(() => ({ data: [] }));
      const catList = Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(catList);

      if (categoryId && categoryId !== 'all') {
        setActiveCategory(catList.find(c => c._id === categoryId) || null);
      } else {
        setActiveCategory(null);
      }

      const res = await api.get('/workers', { params, signal });
      setWorkers(res.data.workers || []);
      setPagination(res.data.pagination || { total: 0, totalPages: 0 });
    } catch (requestError) {
      if (signal?.aborted || requestError.code === 'ERR_CANCELED') return;
      setError(requestError.response?.data?.message || 'Professionals could not be loaded. Check your connection and try again.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [categoryId, maxPrice, minPrice, minRating, onlyAvailable, page, searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    const request = window.setTimeout(() => fetchWorkers(controller.signal), 260);
    return () => {
      window.clearTimeout(request);
      controller.abort();
    };
  }, [fetchWorkers]);

  const retryFetch = () => {
    setLoading(true);
    setError('');
    fetchWorkers();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setOnlyAvailable(false);
    setPage(1);
  };

  const handleCategorySwitch = (nextId) => {
    setPage(1);
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/services/${nextId}?search=${encodeURIComponent(trimmed)}` : `/services/${nextId}`);
  };

  return (
    <div className="min-h-[calc(100dvh-65px)] pb-16 relative overflow-x-clip bg-[var(--bg-color)]">
      <AmbientBackground variant="page" />

      <div className="relative z-10 container mx-auto max-w-7xl px-3 sm:px-4 pt-5 sm:pt-7">
        {/* ── Sculpted Bento Header Card ── */}
        <section
          className="anim-panel bento-hero-surface p-5 sm:p-7 mb-6 sm:mb-8 overflow-hidden"
          style={{ '--delay': '40ms' }}
        >
          <div className="halftone-wave opacity-60" aria-hidden="true" />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <Link
                to="/"
                className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
              >
                <ChevronLeft size={14} /> {t('backToHome')}
              </Link>

              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)]/80 backdrop-blur px-3 py-1">
                <span className="w-2 h-2 rounded-full bg-[#b8ff57] anim-pulse-lime" />
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                  {t('foundProsPrefix')} {pagination.total} {t('foundProsSuffix')}
                </span>
              </span>
            </div>

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5">
              <div>
                <h1 className="font-poppins text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-main)] leading-tight">
                  <span className="anim-mask-line">
                    <span className="anim-mask-inner" style={{ '--delay': '100ms' }}>
                      {activeCategory ? categoryLabel(activeCategory) : t('allServices')}
                    </span>
                  </span>
                </h1>
                <div className="mt-2 h-1 w-20 rounded-full progress-lime" />
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto">
                <div className="bento-command-bar flex items-center gap-2.5 px-4 py-2 sm:min-w-[280px] flex-1">
                  <Search size={16} className="opacity-55 shrink-0" />
                  <label htmlFor="worker-list-search" className="sr-only">{t('searchByName')}</label>
                  <input
                    id="worker-list-search"
                    name="worker-list-search"
                    type="text"
                    aria-label={t('searchByName')}
                    className="w-full bg-transparent text-sm font-semibold outline-none placeholder:opacity-50"
                    placeholder={t('searchByName')}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setPage(1);
                      }}
                      aria-label="Clear search"
                      className="p-0.5 rounded-full hover:bg-white/15 opacity-60 hover:opacity-100"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`btn-liquid inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.14em] shrink-0 border ${
                    showFilters || activeFilterCount > 0
                      ? 'bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] border-transparent'
                      : 'bg-[var(--bento-surface)] border-[var(--bento-border)] text-[var(--text-main)]'
                  }`}
                >
                  <Filter size={15} />
                  <span>{t('filters')}</span>
                  {activeFilterCount > 0 && (
                    <span className="pill-lime-solid inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-black">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Category Pills Bar */}
            {categories.length > 0 && (
              <div className="mt-5 flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => handleCategorySwitch('all')}
                  className={`bento-chip shrink-0 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] ${
                    !categoryId || categoryId === 'all' ? 'bento-chip-active' : ''
                  }`}
                >
                  {t('allServices')}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => handleCategorySwitch(cat._id)}
                    className={`bento-chip shrink-0 px-4 py-1.5 text-[11px] font-bold tracking-wide ${
                      categoryId === cat._id ? 'bento-chip-active' : ''
                    }`}
                  >
                    {categoryLabel(cat)}
                  </button>
                ))}
              </div>
            )}

            {/* Expanded Filter Panel */}
            {showFilters && (
              <div className="mt-6 pt-6 border-t border-[var(--bento-border)] grid grid-cols-1 md:grid-cols-3 gap-6 anim-panel" style={{ '--delay': '0ms' }}>
                <div className="space-y-2.5">
                  <label htmlFor="filter-min-price" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">
                    {t('priceRange')}
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      id="filter-min-price"
                      name="minPrice"
                      type="number"
                      aria-label="Minimum price"
                      placeholder="Min"
                      value={minPrice}
                      onChange={(e) => {
                        setMinPrice(e.target.value);
                        setPage(1);
                      }}
                      className="w-full bg-[var(--bento-surface)] border border-[var(--bento-border)] rounded-full py-2.5 px-4 text-[var(--text-main)] text-xs font-bold outline-none focus:border-[#b8ff57]/60 transition"
                    />
                    <span className="text-[var(--text-muted)] font-bold">–</span>
                    <label htmlFor="filter-max-price" className="sr-only">Maximum price</label>
                    <input
                      id="filter-max-price"
                      name="maxPrice"
                      type="number"
                      aria-label="Maximum price"
                      placeholder="Max"
                      value={maxPrice}
                      onChange={(e) => {
                        setMaxPrice(e.target.value);
                        setPage(1);
                      }}
                      className="w-full bg-[var(--bento-surface)] border border-[var(--bento-border)] rounded-full py-2.5 px-4 text-[var(--text-main)] text-xs font-bold outline-none focus:border-[#b8ff57]/60 transition"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">
                    {t('minRating')}
                  </label>
                  <div className="flex gap-2">
                    {[0, 3, 4, 4.5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => {
                          setMinRating(rating);
                          setPage(1);
                        }}
                        className={`bento-chip flex-1 py-2 text-[11px] font-black uppercase ${
                          minRating === rating ? 'bento-chip-active' : ''
                        }`}
                      >
                        {rating === 0 ? t('allLabel') : `${rating}+`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">
                    {t('availability')}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyAvailable(!onlyAvailable);
                        setPage(1);
                      }}
                      className={`btn-liquid flex-1 py-2.5 px-4 rounded-full text-[11px] font-black uppercase tracking-[0.12em] border flex items-center justify-center gap-2 ${
                        onlyAvailable
                          ? 'pill-lime-solid border-transparent'
                          : 'bg-[var(--bento-surface)] border-[var(--bento-border)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${onlyAvailable ? 'bg-current' : 'bg-[var(--text-muted)]'}`} />
                      {onlyAvailable ? t('onlyAvailable') : t('showAll')}
                    </button>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="btn-liquid py-2.5 px-3.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[var(--bento-surface)] border border-[var(--bento-border)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                      >
                        {t('cancel')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Results Grid ── */}
        {loading ? (
          <LoadingState message={t('loadingWorkers')} />
        ) : error ? (
          <ErrorState message={error} onRetry={retryFetch} />
        ) : workers.length === 0 ? (
          <EmptyState
            title={t('noProfessionals')}
            message={t('tryDifferentFilters')}
            actionLabel={t('clearFilters')}
            onAction={clearFilters}
            icon={Search}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {workers.map((worker, idx) => {
                const isAvail = Boolean(worker.isAvailable);
                const delay = `${Math.min(idx * 45, 360)}ms`;
                return (
                  <Link
                    to={`/worker/${worker._id}`}
                    key={worker._id}
                    style={{ '--delay': delay }}
                    className={`anim-panel group relative flex flex-col h-full overflow-hidden transition-transform duration-300 hover:-translate-y-1.5 ${
                      isAvail
                        ? 'bento-worker-lime-lip'
                        : 'rounded-[1.55rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_18px_40px_rgba(0,0,0,0.28)]'
                    }`}
                  >
                    <div className={`${isAvail ? 'bento-worker-body flex-1' : 'flex-1'} p-5 flex flex-col gap-4`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src={worker.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name)}&background=262830&color=f4f5f7`}
                              alt={worker.name}
                              loading="lazy"
                              decoding="async"
                              className="w-14 h-14 rounded-2xl object-cover border border-white/15 transition-transform duration-300 group-hover:scale-105"
                            />
                            <span
                              className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 ${
                                isAvail ? 'border-[#141519] bg-[#b8ff57] anim-pulse-lime' : 'border-[var(--bento-surface)] bg-zinc-500'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-poppins font-black text-lg tracking-tight truncate">
                              {worker.name}
                            </h3>
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-60 truncate">
                              {categoryLabel(worker.category) || 'Service Professional'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] shrink-0 border ${
                            isAvail
                              ? 'bg-[#b8ff57]/10 text-[#b8ff57] border-[#b8ff57]/30'
                              : 'bg-white/5 text-[var(--text-muted)] border-[var(--bento-border)]'
                          }`}
                        >
                          {isAvail ? t('available') : t('busy')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 opacity-75">
                          <MapPin size={12} className={isAvail ? 'text-[#64f4c8]' : 'opacity-60'} />
                          {Number.isFinite(worker.distance) ? `${worker.distance} ${t('kmAway')}` : t('locationOnBooking')}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-amber-400 font-black">
                          <Star size={11} fill="currentColor" />
                          <span>{worker.rating || 0}</span>
                          <span className="opacity-65 font-bold">({worker.reviewCount || 0})</span>
                        </span>
                      </div>

                      {Array.isArray(worker.skills) && worker.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {worker.skills.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full border border-[var(--bento-border)] bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold opacity-80"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Signature footer lip */}
                    {isAvail ? (
                      <div className="px-5 py-2.5 flex items-center justify-between text-[11px] font-black tracking-wider shrink-0">
                        <span className="inline-flex items-center gap-1.5 uppercase">
                          <Zap size={13} /> {t('readyToBook')}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span>৳{worker.pricePerHour || 0}<span className="font-bold opacity-75">{t('perHr')}</span></span>
                          <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                      </div>
                    ) : (
                      <div className="border-t border-[var(--bento-border)] px-5 py-3 flex items-center justify-between text-xs font-black bg-white/[0.02]">
                        <span className="uppercase tracking-[0.12em] text-[10px] text-[var(--text-muted)]">
                          {t('currentlyBusy')}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-main)]">
                          <span>৳{worker.pricePerHour || 0}<span className="font-normal opacity-55">{t('perHr')}</span></span>
                          <ArrowRight size={14} className="opacity-60 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(current => current - 1)}
                  className="btn-liquid rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.14em] text-[var(--text-main)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t('previous')}
                </button>
                <span className="rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)]">
                  {page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(current => current + 1)}
                  className="btn-liquid rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.14em] text-[var(--text-main)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t('next')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default WorkerList;
