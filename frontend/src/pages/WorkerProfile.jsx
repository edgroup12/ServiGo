import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  MapPin,
  CheckCircle2,
  Shield,
  ChevronLeft,
  ArrowRight,
  Info,
  Zap,
  Sparkles
} from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';
import { ErrorState, LoadingState } from '../components/AsyncState';
import { useLanguage } from '../context/LanguageContext';

const WorkerProfile = () => {
  const { t, categoryLabel } = useLanguage();
  const { workerId } = useParams();
  const navigate = useNavigate();
  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchWorker = async () => {
      try {
        setLoading(true);
        setError('');
        const [workerRes, reviewsRes] = await Promise.all([
          api.get(`/workers/${workerId}`),
          api.get(`/workers/${workerId}/reviews`).catch(() => ({ data: { reviews: [] } }))
        ]);
        if (!cancelled) {
          setWorker(workerRes.data);
          setReviews(Array.isArray(reviewsRes.data?.reviews) ? reviewsRes.data.reviews : []);
        }
      } catch (requestError) {
        if (!cancelled) {
          setWorker(null);
          setReviews([]);
          setError(requestError.response?.data?.message || 'This professional could not be loaded. Check your connection and try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchWorker();
    return () => {
      cancelled = true;
    };
  }, [workerId, retryKey]);

  if (loading) return <LoadingState message="Loading professional profile..." />;
  if (error || !worker) {
    return (
      <div className="min-h-[calc(100dvh-65px)] px-4 py-24 relative bg-[var(--bg-color)]">
        <AmbientBackground variant="page" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <ErrorState message={error || 'Professional not found.'} onRetry={() => setRetryKey(key => key + 1)} />
        </div>
      </div>
    );
  }

  const isAvail = Boolean(worker.isAvailable);
  const ratingScore = Number.isFinite(Number(worker.rating)) ? Number(worker.rating) : 0;
  const ratingPct = Math.min(100, Math.max(0, Math.round((ratingScore / 5) * 100)));

  return (
    <div className="min-h-[calc(100dvh-65px)] pb-28 lg:pb-14 relative overflow-x-clip bg-[var(--bg-color)]">
      <AmbientBackground variant="page" />

      <div className="relative z-10 container mx-auto max-w-5xl px-3 sm:px-4 pt-5 sm:pt-7">
        {/* ── Sculpted Cinematic Bento Cover Banner (replaces flat purple slab) ── */}
        <div
          className="anim-panel relative h-44 sm:h-52 bento-hero-surface overflow-hidden mb-5"
          style={{ '--delay': '30ms' }}
        >
          <AmbientBackground variant="banner" />

          <div className="relative z-10 flex items-start justify-between p-4 sm:p-6">
            <Link
              to={`/services/${worker.category?._id || 'all'}`}
              className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)]/80 backdrop-blur-md px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-main)] hover:border-[var(--bento-alabaster)]"
            >
              <ChevronLeft size={15} /> {t('allServices')}
            </Link>

            <span
              className={`inline-flex items-center gap-2 rounded-full border backdrop-blur-md px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] ${
                isAvail
                  ? 'border-[#b8ff57]/35 bg-[#b8ff57]/10 text-[#b8ff57]'
                  : 'border-[var(--bento-border)] bg-[var(--bento-surface)]/80 text-[var(--text-muted)]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isAvail ? 'bg-[#b8ff57] anim-pulse-lime' : 'bg-zinc-500'}`} />
              {isAvail ? t('availableForWork') : t('busyNow')}
            </span>
          </div>

          <div className="absolute bottom-4 right-5 hidden sm:flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] z-10">
            <Sparkles size={12} className="text-[#b8ff57]" />
            <span>{categoryLabel(worker.category) || 'Professional'}</span>
          </div>
        </div>

        {/* ── Two-Column Obsidian Bento Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-5 items-start">
          {/* Left Column: Profile + Reviews */}
          <div className="space-y-5">
            <section
              className="anim-panel rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_24px_60px_rgba(0,0,0,0.34)] p-6 sm:p-8 -mt-20 relative z-20"
              style={{ '--delay': '90ms' }}
            >
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 -mt-20 sm:-mt-24 mb-6 text-center sm:text-left">
                <div className="relative shrink-0">
                  <img
                    src={worker.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name)}&background=262830&color=f4f5f7`}
                    alt={worker.name}
                    className="w-28 h-28 sm:w-32 sm:h-32 rounded-[1.85rem] object-cover border-4 border-[var(--bento-surface)] shadow-2xl"
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-4 border-[var(--bento-surface)] ${
                      isAvail ? 'bg-[#b8ff57] anim-pulse-lime' : 'bg-zinc-500'
                    }`}
                  />
                </div>

                <div className="min-w-0 flex-1 pb-1">
                  <h1 className="font-poppins text-3xl sm:text-4xl font-black text-[var(--text-main)] tracking-tight flex items-center justify-center sm:justify-start gap-2.5">
                    <span className="anim-mask-line">
                      <span className="anim-mask-inner" style={{ '--delay': '140ms' }}>
                        {worker.name}
                      </span>
                    </span>
                    <CheckCircle2 size={24} className="text-[#b8ff57] shrink-0" />
                  </h1>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--text-muted)] mt-1">
                    {categoryLabel(worker.category) || 'Professional'}
                  </p>
                </div>
              </div>

              {/* Liquid Stat Chips */}
              <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pb-6 border-b border-[var(--bento-border)]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3.5 py-1.5 text-xs font-black text-amber-400">
                  <Star size={14} fill="currentColor" />
                  {ratingScore.toFixed(1)}
                  <span className="font-semibold opacity-70">({worker.reviewCount || 0})</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-white/[0.04] px-3.5 py-1.5 text-xs font-bold text-[var(--text-secondary)]">
                  <MapPin size={14} className="text-[#64f4c8]" />
                  {Number.isFinite(worker.distance) ? `${worker.distance} ${t('kmAway')}` : t('locationOnBooking')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ff57]/30 bg-[#b8ff57]/10 px-3.5 py-1.5 text-xs font-black text-[#b8ff57]">
                  <Shield size={14} />
                  {t('verified')}
                </span>
              </div>

              {/* About */}
              <div className="py-6 border-b border-[var(--bento-border)]">
                <h2 className="font-poppins text-sm font-black uppercase tracking-[0.16em] text-[var(--text-main)] flex items-center gap-2 mb-3">
                  <Info size={16} className="text-[#64f4c8]" />
                  {t('about')}
                </h2>
                <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-[var(--text-secondary)]">
                  {worker.bio || `Hi, I'm ${worker.name}. I provide top-quality ${worker.category?.name || 'services'} with over 5 years of experience.`}
                </p>
              </div>

              {/* Expertise Chips (monochrome liquid glass — zero purple) */}
              <div className="pt-6">
                <h2 className="font-poppins text-sm font-black uppercase tracking-[0.16em] text-[var(--text-main)] mb-3.5">
                  {t('expertise')}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {worker.skills?.map((skill, index) => (
                    <span
                      key={index}
                      className="btn-liquid rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] px-4 py-2 text-[11px] font-black uppercase tracking-[0.1em] text-[var(--text-main)]"
                    >
                      {skill}
                    </span>
                  ))}
                  {(!worker.skills || worker.skills.length === 0) && (
                    <span className="rounded-full border border-[var(--bento-border)] bg-white/[0.04] px-4 py-2 text-xs font-bold text-[var(--text-muted)]">
                      {t('generalService')}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Reviews Card */}
            <section
              className="anim-panel rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.3)] p-6 sm:p-8"
              style={{ '--delay': '170ms' }}
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="font-poppins text-sm font-black uppercase tracking-[0.16em] text-[var(--text-main)] flex items-center gap-2">
                  <Star size={16} className="text-amber-400" fill="currentColor" />
                  {t('customerReviews')}
                </h2>
                <span className="rounded-full border border-[var(--bento-border)] bg-white/[0.04] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </span>
              </div>

              {/* Acid-Lime → Mint Rating Confidence Track */}
              <div className="mb-6">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5">
                  <span>{ratingScore.toFixed(1)} / 5.0</span>
                  <span>{ratingPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full progress-lime transition-all duration-700" style={{ width: `${ratingPct}%` }} />
                </div>
              </div>

              {reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--bento-border)] bg-white/[0.02] px-5 py-6 text-center">
                  <p className="text-sm font-medium text-[var(--text-muted)]">{t('noReviewsYet')}</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {reviews.map((review) => (
                    <article
                      key={review._id}
                      className="rounded-2xl border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] p-4 transition hover:border-white/20"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={review.customer?.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(review.customer?.name || 'Customer')}&background=262830&color=f4f5f7`}
                            alt={review.customer?.name || 'Customer'}
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-[var(--text-main)] truncate">{review.customer?.name || 'Customer'}</p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                              {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-amber-400 text-xs font-black shrink-0">
                          <Star size={11} fill="currentColor" />
                          {review.rating}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">{review.comment}</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sticky Booking Action Card (Signature Acid-Lime Lip!) */}
          <aside className="hidden lg:block lg:sticky lg:top-24 anim-panel" style={{ '--delay': '140ms' }}>
            <div className={`${isAvail ? 'bento-worker-lime-lip' : 'rounded-[1.6rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.3)]'} overflow-hidden`}>
              <div className={`${isAvail ? 'bento-worker-body' : ''} p-6 space-y-5`}>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] opacity-55">
                    {t('hourlyRate')}
                  </p>
                  <div className="mt-1 font-poppins text-4xl font-black tracking-tight flex items-baseline gap-1">
                    <span>৳{worker.pricePerHour || 0}</span>
                    <span className="text-sm font-bold opacity-50">{t('perHr')}</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed opacity-70">
                  {t('readyToBookDesc')}
                </p>

                <ul className="space-y-2.5 text-xs font-bold border-t border-white/10 pt-4">
                  <li className="flex items-center gap-2.5 opacity-85">
                    <Shield size={14} className="text-[#b8ff57] shrink-0" />
                    <span>{t('verified')}</span>
                  </li>
                  <li className="flex items-center gap-2.5 opacity-85">
                    <Star size={14} className="text-amber-400 shrink-0" fill="currentColor" />
                    <span>{ratingScore.toFixed(1)} · {worker.reviewCount || 0} reviews</span>
                  </li>
                  <li className="flex items-center gap-2.5 opacity-85">
                    <MapPin size={14} className="text-[#64f4c8] shrink-0" />
                    <span>{Number.isFinite(worker.distance) ? `${worker.distance} ${t('kmAway')}` : t('locationOnBooking')}</span>
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => navigate(`/book/${worker._id}`)}
                  disabled={!isAvail}
                  className="btn-liquid group w-full flex items-center justify-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] py-3.5 px-6 text-xs font-black uppercase tracking-[0.16em] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>{isAvail ? t('bookNow') : t('unavailable')}</span>
                  <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>

              {isAvail && (
                <div className="px-6 py-2.5 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em]">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap size={12} /> {t('readyToBook')}
                  </span>
                  <span>{t('verified')}</span>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* ── Mobile / Tablet Floating Liquid Pill Booking Dock (replaces clunky grey full-width bar) ── */}
      <div className="lg:hidden fixed bottom-3 left-3 right-3 z-50">
        <div className="bento-command-bar mx-auto max-w-lg px-5 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-[0.16em] opacity-55">
              {t('hourlyRate')}
            </p>
            <div className="font-poppins text-xl font-black tracking-tight">
              ৳{worker.pricePerHour || 0}<span className="text-xs font-semibold opacity-55">{t('perHr')}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/book/${worker._id}`)}
            disabled={!isAvail}
            className="btn-liquid group inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.14em] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>{isAvail ? t('bookNow') : t('unavailable')}</span>
            <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorkerProfile;
