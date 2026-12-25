import { useState } from 'react';
import { format } from 'date-fns';
import { Eye, CalendarClock, Clock, CheckCircle2, XCircle, MessageSquare, MapPin, CalendarPlus, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../AsyncState';
import { useLanguage } from '../../context/LanguageContext';

const StatusBadge = ({ status, label }) => {
  const configs = {
    pending: { color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/25', icon: Clock },
    completed: { color: 'text-[#b8ff57]', bg: 'bg-[#b8ff57]/10', border: 'border-[#b8ff57]/30', icon: CheckCircle2 },
    declined: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-400/25', icon: XCircle },
    cancelled: { color: 'text-zinc-400', bg: 'bg-zinc-500/15', border: 'border-zinc-500/30', icon: XCircle },
    confirmed: { color: 'text-[#64f4c8]', bg: 'bg-[#64f4c8]/10', border: 'border-[#64f4c8]/30', icon: CheckCircle2 },
  };

  const config = configs[status] || configs.pending;
  const Icon = config.icon;

  return (
    <span className={`inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full border ${config.bg} ${config.color} ${config.border} text-[10px] font-black uppercase tracking-widest`}>
      <Icon size={12} />
      {label}
    </span>
  );
};

const RecentBookings = ({ bookings, onOpenChat, onTrackWorker, onRateBooking, onViewDetails }) => {
  const { t, categoryLabel } = useLanguage();
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const visibleBookings = showAll ? bookings : bookings.slice(0, 5);

  const statusLabels = {
    pending: t('statusPending'),
    confirmed: t('statusConfirmed'),
    completed: t('statusCompleted'),
    declined: t('statusDeclined'),
    cancelled: t('statusCancelled'),
  };

  if (bookings.length === 0) {
    return (
      <div id="recent-bookings">
        <EmptyState
          title="No bookings yet"
          message="Book a trusted professional and your service history will appear here."
          actionLabel={t('exploreServices')}
          onAction={() => navigate('/services/all')}
          icon={CalendarPlus}
        />
      </div>
    );
  }

  return (
    <div id="recent-bookings" className="glass-card overflow-hidden border-gradient-premium">
      <div className="p-5 sm:p-8 border-b border-white/5 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-black text-white font-poppins tracking-tight">{t('recentBookingsTitle')}</h3>
          <p className="text-white/60 text-xs font-bold uppercase tracking-wider mt-1">{t('transactionOverview')}</p>
        </div>
        {bookings.length > 5 && (
          <button
            type="button"
            onClick={() => setShowAll(current => !current)}
            className="btn-liquid px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-white/75 hover:text-white hover:bg-white/10"
            aria-expanded={showAll}
          >
            {showAll ? 'Show Recent' : `View All (${bookings.length})`}
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left border-collapse">
          <thead>
            <tr className="bg-white/[0.02]">
              <th className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest">{t('serviceProvider')}</th>
              <th className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest">{t('dateTimeCol')}</th>
              <th className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest">{t('statusCol')}</th>
              <th className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest">{t('priceCol')}</th>
              <th className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest text-right">{t('actionsCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visibleBookings.map((booking) => {
              const canModify = booking.status === 'pending' || booking.status === 'confirmed';
              return (
                <tr
                  key={booking._id}
                  className="hover:bg-white/[0.03] transition-colors group"
                >
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={booking.worker?.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(booking.worker?.name || 'W')}&background=262830&color=f4f5f7`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                      <div>
                        <p className="text-sm font-bold text-white tracking-wide">{booking.worker?.name || 'Professional'}</p>
                        <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest mt-0.5">
                          {categoryLabel(booking.worker?.category) || 'Service'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <p className="text-white/80 text-sm font-bold">{format(new Date(booking.date), 'MMM dd, yyyy')}</p>
                    <p className="text-[10px] font-bold text-white/45 uppercase tracking-widest mt-0.5">
                      {format(new Date(booking.date), 'hh:mm a')} · {booking.estimatedHours || 2} {t('hrs')}
                    </p>
                  </td>
                  <td className="px-6 py-5">
                    <StatusBadge status={booking.status} label={statusLabels[booking.status] || booking.status} />
                  </td>
                  <td className="px-6 py-5">
                    <p className="text-sm font-black text-white tracking-tight">৳{Number(booking.estimatedPrice || 0).toLocaleString()}</p>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChat?.(booking)}
                        className="btn-liquid p-2 bg-[var(--bento-alabaster-strong)] rounded-xl text-[var(--bento-ink-dark)]"
                        title={t('chat')}
                        aria-label={t('chat')}
                      >
                        <MessageSquare size={15} />
                      </button>
                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => onTrackWorker?.(booking)}
                          className="btn-liquid p-2 rounded-xl border border-[#64f4c8]/30 bg-[#64f4c8]/10 text-[#64f4c8]"
                          title={t('trackLive')}
                          aria-label={t('trackLive')}
                        >
                          <MapPin size={15} />
                        </button>
                      )}
                      {booking.status === 'completed' && (
                        booking.review ? (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-amber-400/25 bg-amber-400/10 px-2.5 py-2 text-[10px] font-black text-amber-400" title={t('reviewed')}>
                            <Star size={13} fill="currentColor" />
                            {booking.review.rating}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRateBooking?.(booking)}
                            className="btn-liquid inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/15 px-2.5 py-2 text-[10px] font-black uppercase tracking-wider text-amber-400"
                          >
                            <Star size={13} />
                            {t('rateService')}
                          </button>
                        )
                      )}
                      {canModify && onViewDetails && (
                        <button
                          type="button"
                          onClick={() => onViewDetails(booking, 'reschedule')}
                          className="btn-liquid inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[10px] font-black uppercase tracking-wider text-white/80 hover:text-white"
                          title={t('reschedule')}
                          aria-label={t('reschedule')}
                        >
                          <CalendarClock size={14} />
                          <span className="hidden xl:inline">{t('reschedule')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewDetails?.(booking, 'details')}
                        className="btn-liquid inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[10px] font-black uppercase tracking-wider text-white/80 hover:text-white"
                        title={t('viewDetails')}
                        aria-label={t('viewDetails')}
                      >
                        <Eye size={14} />
                        <span className="hidden xl:inline">{t('viewDetails')}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentBookings;
