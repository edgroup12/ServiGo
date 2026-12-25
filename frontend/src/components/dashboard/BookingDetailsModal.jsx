import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  FileText,
  Printer,
  MessageSquare,
  Star,
  AlertCircle,
  CalendarClock,
  XCircle,
  CheckCircle2
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../Toast';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_STYLE = {
  pending: 'bg-amber-400/10 text-amber-400 border-amber-400/25',
  confirmed: 'bg-[#64f4c8]/10 text-[#64f4c8] border-[#64f4c8]/30',
  completed: 'bg-[#b8ff57]/10 text-[#b8ff57] border-[#b8ff57]/30',
  declined: 'bg-red-500/10 text-red-400 border-red-400/25',
  cancelled: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

const HOUR_OPTIONS = [1, 2, 3, 4, 6, 8];

const toLocalDateInput = (dateVal) => {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toLocalTimeInput = (dateVal) => {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const BookingDetailsModal = ({
  booking,
  role = 'customer',
  initialMode = 'details',
  onClose,
  onBookingUpdated,
  onOpenChat,
  onTrackWorker,
  onRateBooking
}) => {
  const { toast } = useToast();
  const { t, categoryLabel } = useLanguage();
  const [mode, setMode] = useState(initialMode); // 'details' | 'reschedule' | 'cancel'
  const [dateInput, setDateInput] = useState(() => toLocalDateInput(booking.date));
  const [timeInput, setTimeInput] = useState(() => toLocalTimeInput(booking.date));
  const [hoursInput, setHoursInput] = useState(() => booking.estimatedHours || 2);
  const [cancelReason, setCancelReason] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hourLabel = (hrs) => (hrs === 1 && t('hrs') === 'hrs' ? '1 hr' : `${hrs} ${t('hrs')}`);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const statusLabels = {
    pending: t('statusPending'),
    confirmed: t('statusConfirmed'),
    completed: t('statusCompleted'),
    declined: t('statusDeclined'),
    cancelled: t('statusCancelled'),
  };

  const canModify = role === 'customer' && (booking.status === 'pending' || booking.status === 'confirmed');
  const otherPerson = role === 'worker' ? booking.customer : booking.worker;
  const bookingDateObj = new Date(booking.date);
  const isValidDate = !Number.isNaN(bookingDateObj.getTime());
  const estimatedHours = booking.estimatedHours || 2;
  const unitPrice = Number.isFinite(Number(booking.worker?.pricePerHour))
    ? Number(booking.worker.pricePerHour)
    : Math.round((booking.estimatedPrice || 0) / estimatedHours);

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: cancelReason.trim()
      });
      toast('Booking cancelled.', 'success');
      onBookingUpdated?.(data);
      onClose();
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to cancel booking.';
      setFormError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const nextDate = new Date(`${dateInput}T${timeInput}`);
    if (Number.isNaN(nextDate.getTime()) || nextDate <= new Date()) {
      const message = 'Please select a valid future date and time.';
      setFormError(message);
      toast(message, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/reschedule`, {
        date: nextDate.toISOString(),
        estimatedHours: hoursInput
      });
      toast('Booking rescheduled successfully.', 'success');
      onBookingUpdated?.(data);
      setMode('details');
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to reschedule booking.';
      setFormError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-md print:bg-white print:p-0"
    >
      <div className="anim-panel relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_30px_80px_rgba(0,0,0,0.65)] p-5 sm:p-7 print:border-0 print:shadow-none print:max-h-none">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--bento-border)]">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {t('bookingId')} #{String(booking._id || '').slice(-6).toUpperCase()}
            </p>
            <h2 id="booking-details-title" className="mt-1 font-poppins text-2xl font-black tracking-tight text-[var(--text-main)]">
              {t('bookingDetails')}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] ${STATUS_STYLE[booking.status] || STATUS_STYLE.pending}`}>
                <CheckCircle2 size={11} />
                {statusLabels[booking.status] || booking.status}
              </span>
              {booking.rescheduledAt && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--bento-border)] bg-white/5 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                  <CalendarClock size={11} /> {t('rescheduledLabel')}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="btn-liquid w-9 h-9 rounded-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] text-[var(--text-secondary)] hover:text-[var(--text-main)] flex items-center justify-center shrink-0 print:hidden"
          >
            <X size={17} />
          </button>
        </div>

        {/* Counterparty card */}
        <div className="my-5 flex items-center justify-between gap-4 rounded-2xl bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] p-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={otherPerson?.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(otherPerson?.name || 'U')}&background=262830&color=f4f5f7`}
              alt={otherPerson?.name || 'User'}
              className="w-12 h-12 rounded-2xl object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-black text-base text-[var(--text-main)] truncate">{otherPerson?.name || 'Professional'}</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] truncate">
                {role === 'worker' ? (otherPerson?.phone || 'Customer') : (categoryLabel(booking.worker?.category) || 'Service')}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">{t('estimatedTotal')}</p>
            <p className="font-poppins text-xl font-black text-[var(--text-main)]">
              ৳{Number(booking.estimatedPrice || 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Mode Views */}
        {mode === 'details' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--bento-border)] bg-white/[0.03] p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  <Calendar size={12} className="text-[#b8ff57]" /> {t('date')}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--text-main)]">
                  {isValidDate ? format(bookingDateObj, 'MMM dd, yyyy') : '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--bento-border)] bg-white/[0.03] p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  <Clock size={12} className="text-[#64f4c8]" /> {t('time')} · {t('duration')}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--text-main)]">
                  {isValidDate ? format(bookingDateObj, 'hh:mm a') : '—'} · {hourLabel(estimatedHours)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--bento-border)] bg-white/[0.03] p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1">
                <MapPin size={12} className="text-[#64f4c8]" /> {t('address')}
              </p>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">{booking.address || '—'}</p>
            </div>

            <div className="rounded-2xl border border-[var(--bento-border)] bg-white/[0.03] p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1">
                <FileText size={12} className="text-[#b8ff57]" /> {t('issue')}
              </p>
              <p className="text-sm font-medium text-[var(--text-secondary)] leading-relaxed">{booking.description || '—'}</p>
            </div>

            <div className="rounded-2xl border border-[var(--bento-border)] bg-white/[0.03] p-4 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
                <CreditCard size={14} className="text-[#64f4c8]" /> {t('paymentMethod')}
              </span>
              <span className="text-xs font-black uppercase tracking-[0.12em] text-[var(--text-main)]">
                {booking.paymentMethod === 'Cash' ? t('cashOnCompletion') : booking.paymentMethod}
              </span>
            </div>

            {booking.status === 'cancelled' && booking.cancelReason && (
              <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-4 flex items-start gap-2.5">
                <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-red-300">{t('cancelReason')}</p>
                  <p className="mt-1 text-xs font-medium text-red-200">{booking.cancelReason}</p>
                </div>
              </div>
            )}

            {/* Action bar */}
            <div className="pt-4 border-t border-[var(--bento-border)] flex flex-wrap items-center justify-between gap-2 print:hidden">
              {onOpenChat && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChat(booking);
                    onClose();
                  }}
                  className="btn-liquid inline-flex items-center gap-1.5 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
                >
                  <MessageSquare size={13} /> {t('chat')}
                </button>
              )}

              {role === 'customer' && booking.status === 'confirmed' && onTrackWorker && (
                <button
                  type="button"
                  onClick={() => {
                    onTrackWorker(booking);
                    onClose();
                  }}
                  className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[#64f4c8]/30 bg-[#64f4c8]/10 text-[#64f4c8] px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
                >
                  <MapPin size={13} /> {t('trackLive')}
                </button>
              )}

              {role === 'customer' && booking.status === 'completed' && !booking.review && onRateBooking && (
                <button
                  type="button"
                  onClick={() => {
                    onRateBooking(booking);
                    onClose();
                  }}
                  className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-400 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
                >
                  <Star size={13} /> {t('rateService')}
                </button>
              )}

              {canModify && (
                <>
                  <button
                    type="button"
                    onClick={() => { setFormError(''); setMode('reschedule'); }}
                    className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] text-[var(--text-main)] px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
                  >
                    <CalendarClock size={13} /> {t('reschedule')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormError(''); setMode('cancel'); }}
                    className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/10 text-red-400 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
                  >
                    <XCircle size={13} /> {t('cancelBooking')}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-main)] px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.1em]"
              >
                <Printer size={13} /> {t('printReceipt')}
              </button>
            </div>
          </div>
        )}

        {mode === 'reschedule' && (
          <form onSubmit={handleRescheduleSubmit} className="space-y-4">
            {formError && (
              <div role="alert" className="rounded-2xl border border-red-400/30 bg-red-500/15 p-3.5 text-xs font-bold text-red-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="reschedule-date" className="block text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5 ml-1">
                  {t('date')}
                </label>
                <input
                  id="reschedule-date"
                  type="date"
                  required
                  min={toLocalDateInput(new Date())}
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] px-4 py-3 text-sm font-semibold text-[var(--text-main)] outline-none focus:border-[#b8ff57]/60"
                />
              </div>
              <div>
                <label htmlFor="reschedule-time" className="block text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5 ml-1">
                  {t('time')}
                </label>
                <input
                  id="reschedule-time"
                  type="time"
                  required
                  value={timeInput}
                  onChange={(e) => setTimeInput(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] px-4 py-3 text-sm font-semibold text-[var(--text-main)] outline-none focus:border-[#b8ff57]/60"
                />
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-2 ml-1">
                {t('estimatedHours')}
              </p>
              <div className="flex flex-wrap gap-2">
                {HOUR_OPTIONS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setHoursInput(hrs)}
                    className={`bento-chip px-3.5 py-1.5 text-xs font-black ${hoursInput === hrs ? 'bento-chip-active' : ''}`}
                  >
                    {hourLabel(hrs)}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-bold text-[var(--text-secondary)]">
                {t('estimatedTotal')}: <span className="text-[var(--text-main)] font-black">৳{Number(unitPrice * hoursInput).toLocaleString()}</span>
              </p>
            </div>

            <div className="pt-3 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMode('details')}
                className="btn-liquid rounded-full border border-[var(--bento-border)] bg-white/5 px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-liquid rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] disabled:opacity-50"
              >
                {submitting ? '...' : t('saveSchedule')}
              </button>
            </div>
          </form>
        )}

        {mode === 'cancel' && (
          <form onSubmit={handleCancelSubmit} className="space-y-4">
            {formError && (
              <div role="alert" className="rounded-2xl border border-red-400/30 bg-red-500/15 p-3.5 text-xs font-bold text-red-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-4 flex items-start gap-2.5 text-xs font-medium text-red-200">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <span>Are you sure you want to cancel this booking? The assigned professional will be notified immediately.</span>
            </div>

            <div>
              <label htmlFor="cancel-reason" className="block text-[10px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5 ml-1">
                {t('cancelReason')}
              </label>
              <textarea
                id="cancel-reason"
                rows="3"
                maxLength={300}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={t('cancelReasonPlaceholder')}
                className="w-full rounded-2xl border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] p-3.5 text-sm font-medium text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none focus:border-red-400/50 resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMode('details')}
                className="btn-liquid rounded-full border border-[var(--bento-border)] bg-white/5 px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                {t('keepBooking')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-liquid rounded-full bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] disabled:opacity-50"
              >
                {submitting ? '...' : t('confirmCancel')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default BookingDetailsModal;
