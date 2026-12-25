import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  X,
  MapPin,
  DollarSign,
  Briefcase,
  Clock,
  User,
  MessageSquare
} from 'lucide-react';
import api from '../services/api';
import { format } from 'date-fns';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import StatCard from '../components/dashboard/StatCard';
import ChatBox from '../components/ChatBox';
import LocationBroadcaster from '../components/dashboard/LocationBroadcaster';
import TactileSwitch from '../components/TactileSwitch';
import BookingDetailsModal from '../components/dashboard/BookingDetailsModal';
import WorkerHistoryModal from '../components/dashboard/WorkerHistoryModal';
import { ErrorState, LoadingState } from '../components/AsyncState';

const WorkerDashboard = ({ currentUser, setCurrentUser, theme, toggleTheme }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [updatingBookingId, setUpdatingBookingId] = useState('');
  const [availabilityOverride, setAvailabilityOverride] = useState(null);
  const isAvailable = availabilityOverride ?? (currentUser?.isAvailable ?? true);

  const toggleAvailability = async () => {
    const previousState = isAvailable;
    const newState = !previousState;
    setAvailabilityOverride(newState);
    if (setCurrentUser) setCurrentUser(prev => ({ ...prev, isAvailable: newState }));

    try {
      await api.patch(`/users/${currentUser._id}/availability`, { isAvailable: newState });
      setAvailabilityOverride(null);
      toast(newState ? 'You are now available for hire.' : 'You are now marked unavailable.', 'success');
    } catch (error) {
      console.error('Failed to update availability:', error);
      setAvailabilityOverride(null);
      if (setCurrentUser) setCurrentUser(prev => ({ ...prev, isAvailable: previousState }));
      toast('Failed to update availability. Please try again.', 'error');
    }
  };

  const fetchBookings = useCallback(async () => {
    try {
      const res = await api.get(`/bookings/user/${currentUser._id}`);
      setBookings(res.data);
      setError('');
    } catch (requestError) {
      console.error('Error fetching bookings', requestError);
      setError('Your jobs could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [currentUser._id]);

  useEffect(() => {
    const request = window.setTimeout(fetchBookings, 0);
    return () => window.clearTimeout(request);
  }, [fetchBookings]);

  useEffect(() => {
    const section = searchParams.get('section');
    if (!section) return undefined;
    const request = window.setTimeout(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    }, 0);
    return () => window.clearTimeout(request);
  }, [searchParams]);

  const retryFetch = () => {
    setLoading(true);
    setError('');
    fetchBookings();
  };

  const updateBookingStatus = async (bookingId, status) => {
    if (updatingBookingId === bookingId) return;
    setUpdatingBookingId(bookingId);
    try {
      const res = await api.patch(`/bookings/${bookingId}/status`, { status });
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status: res.data.status } : b));
      toast(`Job ${status} successfully!`, 'success');
    } catch (error) {
      console.error('Error updating status:', error);
      toast(error.response?.data?.message || 'Failed to update status. Please check your connection and try again.', 'error');
    } finally {
      setUpdatingBookingId('');
    }
  };

  const normalizedJobSearch = jobSearchQuery.toLowerCase();
  const visibleBookings = bookings.filter(booking => {
    if (!normalizedJobSearch) return true;
    return [
      booking.customer?.name,
      booking.address,
      booking.description,
      booking.status
    ].some(value => value?.toLowerCase().includes(normalizedJobSearch));
  });
  const pendingRequests = visibleBookings.filter(b => b.status === 'pending');
  const activeJobs = visibleBookings.filter(b => b.status === 'confirmed');
  const pastJobs = visibleBookings.filter(b => ['completed', 'declined', 'cancelled'].includes(b.status));
  const allPendingRequests = bookings.filter(b => b.status === 'pending');
  const allActiveJobs = bookings.filter(b => b.status === 'confirmed');

  // Calculate earnings
  const earnings = bookings.filter(b => b.status === 'completed').reduce((acc, curr) => acc + (curr.estimatedPrice || 0), 0);

  if (!currentUser) return null;

  if (loading) {
    return (
      <DashboardLayout user={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme}>
        <LoadingState message="Loading your portal..." />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout user={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme}>
        <ErrorState message={error} onRetry={retryFetch} />
      </DashboardLayout>
    );
  }

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const stats = [
    {
      icon: Briefcase,
      label: t('activeJobs'),
      value: allActiveJobs.length,
      trend: '+3',
      colorClass: 'bg-neon-blue',
      onClick: () => scrollToSection('active-jobs')
    },
    {
      icon: Calendar,
      label: t('newRequests'),
      value: allPendingRequests.length,
      trend: '+5',
      colorClass: 'bg-neon-teal',
      onClick: () => scrollToSection('incoming-requests')
    },
    {
      icon: Check,
      label: t('completedJobs'),
      value: bookings.filter(b => b.status === 'completed').length,
      trend: '+12%',
      colorClass: 'bg-neon-green',
      onClick: () => scrollToSection('recent-history')
    },
    {
      icon: DollarSign,
      label: t('totalEarnings'),
      value: `৳${earnings.toLocaleString()}`,
      trend: '+24%',
      colorClass: 'bg-neon-purple',
      onClick: () => scrollToSection('recent-history')
    },
  ];

  return (
    <DashboardLayout
      user={currentUser}
      setCurrentUser={setCurrentUser}
      theme={theme}
      toggleTheme={toggleTheme}
      onSearch={setJobSearchQuery}
      searchPlaceholder="Search jobs or customers..."
    >
      {/* Hero Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 sm:mb-12">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white font-poppins tracking-tighter mb-2">
            {t('workerPortal')} <span className="text-gradient">{t('workerPortalTail')}</span>
          </h1>
          <p className="text-white/60 font-bold text-sm tracking-wide uppercase">
            {t('workerPortalSub')}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:flex-wrap sm:gap-4">
          <button
            onClick={() => navigate('/worker-dashboard/profile')}
            className="btn-liquid flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--bento-surface)] border border-[var(--bento-border)] text-[var(--text-main)]"
          >
            <User size={16} />
            {t('profileSettings')}
          </button>
          <div className="flex items-center justify-between sm:justify-start gap-3 px-4 py-2 rounded-full bg-[var(--bento-surface)] border border-[var(--bento-border)]">
            <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--text-main)]">
              <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-[#b8ff57] anim-pulse-lime' : 'bg-white/30'}`} />
              {isAvailable ? t('available') : t('offline')}
            </span>
            <TactileSwitch
              checked={isAvailable}
              onChange={toggleAvailability}
              labelOn="ON"
              labelOff="OFF"
              ariaLabel="Toggle worker availability"
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 mb-8 sm:mb-12">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-12">
          {/* New Requests */}
          <section id="incoming-requests">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-white font-poppins tracking-tight flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#64f4c8] animate-pulse"></span>
                {t('incomingRequests')}
              </h2>
              <span className="px-3 py-1 bg-neon-teal/10 text-neon-teal text-[10px] font-black rounded-lg uppercase tracking-widest border border-neon-teal/20">
                {pendingRequests.length} New
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="glass-card p-12 text-center border-gradient-premium">
                <Clock size={48} className="text-white/20 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-bold text-white/50 font-poppins">{t('noNewRequests')}</h3>
                <p className="text-xs font-bold text-white/25 uppercase tracking-widest mt-2">{t('allCaughtUp')}</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingRequests.map(req => (
                  <div key={req._id} className="glass-card border-gradient-premium overflow-hidden group">
                    <div className="p-5 sm:p-8 flex flex-col md:flex-row justify-between gap-6 sm:gap-8">
                      <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-teal/20 to-neon-blue/20 border border-white/10 flex items-center justify-center text-neon-teal text-2xl font-black shadow-glow-teal">
                          {req.customer?.name?.charAt(0) || 'C'}
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white font-poppins tracking-tight">{req.customer?.name}</h3>
                          <div className="flex flex-wrap gap-4 mt-2">
                            <div className="flex items-center gap-2 text-white/60 text-xs font-bold">
                              <Calendar size={14} className="text-neon-blue" />
                              {format(new Date(req.date), 'MMM dd, yyyy')}
                            </div>
                            <div className="flex items-center gap-2 text-white/60 text-xs font-bold">
                              <Clock size={14} className="text-neon-purple" />
                              {format(new Date(req.date), 'hh:mm a')}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-left md:text-right">
                        <p className="text-2xl font-black text-white font-poppins">৳{req.estimatedPrice}</p>
                        <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mt-1 bg-white/5 px-2 py-1 rounded-lg border border-white/5 inline-block mb-2">{req.paymentMethod}</p>
                        <button
                          onClick={() => setActiveChat(req)}
                          className="btn-liquid mt-2 p-2 bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] rounded-full w-full flex justify-center items-center gap-2"
                        >
                          <MessageSquare size={14} /> <span className="text-[10px] font-black uppercase tracking-widest">{t('chat')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/5 px-8 py-4 text-xs font-bold text-white/60 border-t border-white/5 flex items-start gap-3">
                      <span className="text-white uppercase tracking-widest text-[10px]">Issue:</span>
                      <span className="leading-relaxed opacity-80">{req.description}</span>
                    </div>

                    <div className="flex border-t border-white/5">
                      <button
                        disabled={updatingBookingId === req._id}
                        onClick={() => updateBookingStatus(req._id, 'declined')}
                        className="flex-1 py-5 text-white/50 font-black text-[10px] uppercase tracking-widest hover:bg-red-500/10 hover:text-red-400 transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <X size={16} /> {t('decline')}
                      </button>
                      <div className="w-px bg-white/5"></div>
                      <button
                        disabled={updatingBookingId === req._id}
                        onClick={() => updateBookingStatus(req._id, 'confirmed')}
                        className="flex-1 py-5 text-[#b8ff57] font-black text-[10px] uppercase tracking-widest hover:bg-[#b8ff57]/10 transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Check size={16} /> {t('acceptJob')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Jobs */}
          <section id="active-jobs">
            <h2 className="text-xl font-black text-white font-poppins tracking-tight mb-8 flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[#b8ff57] anim-pulse-lime"></span>
              {t('currentJobs')}
            </h2>
            {activeJobs.length === 0 ? (
              <div className="glass-card p-12 text-center border-gradient-premium">
                <p className="text-xs font-bold text-white/30 uppercase tracking-widest">{t('noActiveJobs')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeJobs.map(job => (
                  <div key={job._id} className="glass-card border-gradient-premium p-8 relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <span className="bg-neon-blue/10 text-neon-blue text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest mb-3 inline-block border border-neon-blue/20">Confirmed</span>
                        <h3 className="text-lg font-black text-white font-poppins tracking-tight">{job.customer?.name}</h3>
                      </div>
                      <p className="text-xl font-black text-white font-poppins">৳{job.estimatedPrice}</p>
                      <button
                        onClick={() => setActiveChat(job)}
                        className="mt-3 p-2 bg-gradient-primary rounded-lg text-white hover:scale-105 transition-all shadow-glow-blue/20 flex justify-center items-center gap-2"
                      >
                        <MessageSquare size={14} /> <span className="text-[10px] font-bold uppercase tracking-widest">Chat</span>
                      </button>
                    </div>

                    <div className="space-y-3 mb-8">
                      <div className="flex items-center gap-3 text-white/60 text-xs font-bold bg-white/5 p-3 rounded-xl border border-white/5">
                        <MapPin size={14} className="text-neon-blue" />
                        {job.address}
                      </div>
                      <div className="flex items-center gap-3 text-white/60 text-xs font-bold bg-white/5 p-3 rounded-xl border border-white/5">
                        <Clock size={14} className="text-neon-purple" />
                        Scheduled {format(new Date(job.date), 'MMM dd, hh:mm a')}
                      </div>
                    </div>

                    <button
                      disabled={updatingBookingId === job._id}
                      onClick={() => updateBookingStatus(job._id, 'completed')}
                      className="btn-liquid w-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] text-[10px] font-black uppercase tracking-[0.2em] py-4 rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t('markCompleted')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar - History */}
        <div className="space-y-8">
          <div id="recent-history" className="glass-card border-gradient-premium p-8 sticky top-32">
            <h2 className="text-xl font-black text-white font-poppins tracking-tight mb-8">{t('recentHistory')}</h2>

            {pastJobs.length === 0 ? (
              <div className="text-center py-12 text-white/25 font-bold uppercase tracking-widest text-[10px]">{t('noHistoryFound')}</div>
            ) : (
              <div className="space-y-5">
                {pastJobs.slice(0, 5).map(job => (
                  <button
                    key={job._id}
                    type="button"
                    onClick={() => setSelectedBooking(job)}
                    className="w-full text-left pb-5 border-b border-white/5 last:border-0 last:pb-0 group hover:opacity-90 transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-bold text-white group-hover:text-[#b8ff57] transition-colors">{job.customer?.name}</span>
                      <span className="text-sm font-black text-white tracking-tight">৳{Number(job.estimatedPrice || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{format(new Date(job.date), 'MMM dd, yyyy')}</span>
                      {job.status === 'completed' ? (
                        <span className="text-[#b8ff57] text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#b8ff57]/10 border border-[#b8ff57]/30">{t('statusCompleted')}</span>
                      ) : job.status === 'cancelled' ? (
                        <span className="text-zinc-400 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-zinc-500/15 border border-zinc-500/30">{t('statusCancelled')}</span>
                      ) : (
                        <span className="text-red-400 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-red-500/10 border border-red-400/25">{t('statusDeclined')}</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowFullHistory(true)}
              className="btn-liquid mt-8 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] py-3 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-main)]"
            >
              {t('fullHistory')}
            </button>
          </div>

          {/* Quick Support Card */}
          <div className="glass-card p-8 border-gradient-premium relative overflow-hidden">
            <h3 className="text-lg font-black text-white font-poppins tracking-tight mb-2">{t('needHelp')}</h3>
            <p className="text-xs font-bold text-white/45 mb-6 uppercase tracking-wider">{t('supportAvail')}</p>
            <button
              type="button"
              onClick={() => { window.location.href = 'mailto:support@servigo.com'; }}
              className="btn-liquid px-6 py-3 bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] rounded-full text-[10px] font-black uppercase tracking-[0.16em]"
            >
              {t('contactSupport')}
            </button>
          </div>
        </div>
      </div>

      {showFullHistory && (
        <WorkerHistoryModal
          bookings={bookings}
          onClose={() => setShowFullHistory(false)}
          onSelectBooking={(job) => {
            setShowFullHistory(false);
            setSelectedBooking(job);
          }}
        />
      )}

      {selectedBooking && (
        <BookingDetailsModal
          booking={selectedBooking}
          role="worker"
          onClose={() => setSelectedBooking(null)}
          onOpenChat={setActiveChat}
        />
      )}

      {activeChat && (
        <ChatBox
          key={activeChat._id}
          booking={activeChat}
          currentUser={currentUser}
          onClose={() => setActiveChat(null)}
        />
      )}

      <LocationBroadcaster activeBookings={bookings} />
    </DashboardLayout>
  );
};

export default WorkerDashboard;
