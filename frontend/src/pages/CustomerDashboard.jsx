import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Briefcase,
  Plus,
  ArrowUpRight,
  X,
  Star
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import StatCard from '../components/dashboard/StatCard';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import RecentBookings from '../components/dashboard/RecentBookings';
import BookingDetailsModal from '../components/dashboard/BookingDetailsModal';
import { ErrorState, LoadingState } from '../components/AsyncState';

const ChatBox = lazy(() => import('../components/ChatBox'));
const LiveTrackingMap = lazy(() => import('../components/dashboard/LiveTrackingMap'));

const ReviewModal = ({ booking, onClose, onSubmitted }) => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/reviews', {
        bookingId: booking._id,
        rating,
        comment
      });
      toast('Review submitted. Thank you!', 'success');
      onSubmitted(booking._id, data.review);
    } catch (error) {
      toast(error.response?.data?.message || 'Could not submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h3 id="review-modal-title" className="text-xl font-black text-white">{t('reviewModalTitle')}</h3>
            <p className="text-xs font-bold text-white/50 mt-1">{booking.worker?.name || 'Professional'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close review modal" className="p-2 rounded-xl bg-white/5 text-white/60 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 mb-5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <Star
                size={28}
                className={star <= rating ? 'text-amber-400' : 'text-white/25'}
                fill={star <= rating ? 'currentColor' : 'none'}
              />
            </button>
          ))}
        </div>

        <textarea
          rows="3"
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder={t('reviewPlaceholder')}
          className="w-full rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-neon-blue resize-none"
        />

        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-black uppercase tracking-wider text-white/70 hover:bg-white/10">
            {t('cancel')}
          </button>
          <button type="submit" disabled={submitting} className="px-5 py-2.5 rounded-xl bg-gradient-primary text-xs font-black uppercase tracking-wider text-white disabled:opacity-50">
            {submitting ? 'Saving...' : t('submitReview')}
          </button>
        </div>
      </form>
    </div>
  );
};

const CustomerDashboard = ({ currentUser, setCurrentUser, theme, toggleTheme }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [trackingBooking, setTrackingBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [detailState, setDetailState] = useState(null); // { booking, mode }

  const fetchBookings = useCallback(async () => {
    try {
      const res = await api.get(`/bookings/user/${currentUser._id}`);
      setBookings(res.data);
      setError('');
    } catch (requestError) {
      console.error('Error fetching bookings', requestError);
      setError('Your bookings could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [currentUser._id]);

  useEffect(() => {
    const request = window.setTimeout(fetchBookings, 0);
    return () => window.clearTimeout(request);
  }, [fetchBookings]);

  const retryFetch = () => {
    setLoading(true);
    setError('');
    fetchBookings();
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const section = searchParams.get('section');
    if (!section) return undefined;
    const request = window.setTimeout(() => scrollToSection(section), 0);
    return () => window.clearTimeout(request);
  }, [searchParams]);

  if (!currentUser) return null;

  const stats = [
    {
      icon: Calendar,
      label: t('totalBookings'),
      value: bookings.length,
      trend: '+12%',
      colorClass: 'bg-neon-blue',
      onClick: () => scrollToSection('recent-bookings')
    },
    {
      icon: CheckCircle2,
      label: t('completedJobs'),
      value: bookings.filter(b => b.status === 'completed').length,
      trend: '+5%',
      colorClass: 'bg-neon-green',
      onClick: () => scrollToSection('recent-bookings')
    },
    {
      icon: Briefcase,
      label: t('activeServices'),
      value: bookings.filter(b => b.status === 'confirmed').length,
      trend: '+2',
      colorClass: 'bg-neon-teal',
      onClick: () => scrollToSection('recent-bookings')
    },
    {
      icon: ArrowUpRight,
      label: t('totalSpent'),
      value: `৳${bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.estimatedPrice || 0), 0).toLocaleString()}`,
      trend: '+18%',
      colorClass: 'bg-neon-purple',
      onClick: () => toast('Total spent calculated based on all completed bookings.', 'info')
    },
  ];

  return (
    <DashboardLayout
      user={currentUser}
      setCurrentUser={setCurrentUser}
      theme={theme}
      toggleTheme={toggleTheme}
      onSearch={(query) => navigate(query ? `/services/all?search=${encodeURIComponent(query)}` : '/services/all')}
      searchPlaceholder="Search workers or services..."
    >
      {/* Hero Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 sm:mb-12">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white font-poppins tracking-tighter mb-2">
            {t('welcomeBack')}, <span className="text-gradient">{currentUser.name.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-white/60 font-bold text-sm tracking-wide uppercase">
            {t('customerDashboardSub')}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
          <button onClick={() => navigate('/services/all')} className="btn-liquid flex min-h-12 w-full items-center justify-center gap-2 px-5 py-3 sm:w-auto sm:px-6 sm:py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs font-black uppercase tracking-wider text-white/90">
            <Plus size={16} />
            {t('newBooking')}
          </button>
          <button onClick={() => navigate('/services/all')} className="btn-liquid flex min-h-12 w-full items-center justify-center gap-2 px-5 py-3 sm:w-auto sm:px-6 sm:py-4 bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] rounded-full text-xs font-black uppercase tracking-wider">
            <Plus size={16} />
            {t('exploreServices')}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 mb-8 sm:mb-12">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* Charts Section */}
      <DashboardCharts currentUser={currentUser} />

      {/* Recent Activity Table */}
      {loading ? (
        <LoadingState message="Loading your bookings..." compact />
      ) : error ? (
        <ErrorState message={error} onRetry={retryFetch} compact />
      ) : (
        <RecentBookings
          bookings={bookings}
          onOpenChat={setActiveChat}
          onTrackWorker={setTrackingBooking}
          onRateBooking={setReviewBooking}
          onViewDetails={(booking, mode = 'details') => setDetailState({ booking, mode })}
        />
      )}

      {/* Live Tracking Modal */}
      {trackingBooking && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => setTrackingBooking(null)}></div>
          <div className="relative w-full max-w-4xl glass-card border-gradient-premium overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-4 sm:p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neon-blue/20 flex items-center justify-center text-neon-blue shadow-glow-blue/20">
                  <Plus className="rotate-45" size={20} />
                </div>
                <div>
                  <h3 className="text-base sm:text-xl font-black text-white font-poppins tracking-tight">Live Worker Tracking</h3>
                  <p className="text-[10px] font-black text-neon-blue uppercase tracking-widest">Job #{trackingBooking._id.slice(-6)}</p>
                </div>
              </div>
              <button
                onClick={() => setTrackingBooking(null)}
                className="p-2 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-all"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-4 sm:p-6">
              <Suspense fallback={<LoadingState message="Loading live map..." compact />}>
                <LiveTrackingMap key={trackingBooking._id} bookingId={trackingBooking._id} />
              </Suspense>
              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center sm:px-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-blue/20 to-neon-purple/20 border border-white/10 flex items-center justify-center text-neon-blue text-xl font-black">
                    {trackingBooking.worker?.name?.charAt(0) || 'W'}
                  </div>
                  <div>
                    <p className="text-white font-black">{trackingBooking.worker?.name}</p>
                    <p className="text-[10px] text-white/40 uppercase font-black">On the way to your location</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setActiveChat(trackingBooking);
                    setTrackingBooking(null);
                  }}
                  className="w-full sm:w-auto bg-gradient-primary px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-glow-blue/20 hover:scale-105 transition-all"
                >
                  Chat with Worker
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {detailState && (
        <BookingDetailsModal
          booking={detailState.booking}
          initialMode={detailState.mode}
          role="customer"
          onClose={() => setDetailState(null)}
          onBookingUpdated={(updated) => {
            setBookings((prev) => prev.map((b) => (b._id === updated._id ? { ...b, ...updated } : b)));
            setDetailState((prev) => (prev ? { ...prev, booking: { ...prev.booking, ...updated } } : null));
          }}
          onOpenChat={setActiveChat}
          onTrackWorker={setTrackingBooking}
          onRateBooking={setReviewBooking}
        />
      )}

      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={(bookingId, review) => {
            setBookings((prev) => prev.map((b) => (b._id === bookingId ? { ...b, review } : b)));
            setReviewBooking(null);
          }}
        />
      )}

      {activeChat && (
        <Suspense fallback={<LoadingState message="Opening chat..." compact />}>
          <ChatBox
            key={activeChat._id}
            booking={activeChat}
            currentUser={currentUser}
            onClose={() => setActiveChat(null)}
          />
        </Suspense>
      )}
    </DashboardLayout>
  );
};

export default CustomerDashboard;
