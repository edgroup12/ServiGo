import { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { X, Search, Calendar, DollarSign, CheckCircle2, Eye } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_BADGE = {
  completed: 'bg-[#b8ff57]/10 text-[#b8ff57] border-[#b8ff57]/30',
  declined: 'bg-red-500/10 text-red-400 border-red-400/25',
  cancelled: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

const WorkerHistoryModal = ({ bookings = [], onClose, onSelectBooking }) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const pastBookings = useMemo(
    () => bookings.filter((b) => ['completed', 'declined', 'cancelled'].includes(b.status)),
    [bookings]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return pastBookings.filter((job) => {
      if (filter !== 'all' && job.status !== filter) return false;
      if (!normalized) return true;
      return [job.customer?.name, job.address, job.description].some((val) =>
        val?.toLowerCase().includes(normalized)
      );
    });
  }, [pastBookings, filter, query]);

  const totalCompleted = pastBookings.filter((j) => j.status === 'completed');
  const totalEarned = totalCompleted.reduce((sum, j) => sum + (Number(j.estimatedPrice) || 0), 0);
  const closedCount = pastBookings.length - totalCompleted.length;

  const statusLabels = {
    all: t('allLabel'),
    completed: t('statusCompleted'),
    declined: t('statusDeclined'),
    cancelled: t('statusCancelled'),
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-history-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[105] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-md"
    >
      <div className="anim-panel relative w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_30px_80px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--bento-border)] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="worker-history-title" className="font-poppins text-2xl font-black tracking-tight text-[var(--text-main)]">
              {t('fullHistoryTitle')}
            </h2>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] mt-1">
              {pastBookings.length} total records
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="btn-liquid w-9 h-9 rounded-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] text-[var(--text-secondary)] hover:text-[var(--text-main)] flex items-center justify-center"
          >
            <X size={17} />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-3 px-5 sm:px-6 pt-5 shrink-0">
          <div className="rounded-2xl bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] p-3.5">
            <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <CheckCircle2 size={12} className="text-[#b8ff57]" /> {t('completedJobs')}
            </p>
            <p className="mt-1 font-poppins text-xl font-black text-[var(--text-main)]">{totalCompleted.length}</p>
          </div>
          <div className="rounded-2xl bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] p-3.5">
            <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <DollarSign size={12} className="text-[#64f4c8]" /> {t('totalEarnings')}
            </p>
            <p className="mt-1 font-poppins text-xl font-black text-[var(--text-main)]">৳{totalEarned.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] p-3.5">
            <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <Calendar size={12} className="text-red-400" /> {t('closedJobs')}
            </p>
            <p className="mt-1 font-poppins text-xl font-black text-[var(--text-main)]">{closedCount}</p>
          </div>
        </div>

        {/* Search + Filter Pills */}
        <div className="px-5 sm:px-6 pt-4 pb-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between border-b border-[var(--bento-border)] shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
            {['all', 'completed', 'declined', 'cancelled'].map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setFilter(statusKey)}
                className={`bento-chip shrink-0 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] ${
                  filter === statusKey ? 'bento-chip-active' : ''
                }`}
              >
                {statusLabels[statusKey]}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <label htmlFor="worker-history-search" className="sr-only">{t('searchHistoryPlaceholder')}</label>
            <input
              id="worker-history-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchHistoryPlaceholder')}
              className="w-full rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] py-2 pl-9 pr-3 text-xs font-semibold text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#b8ff57]/60"
            />
          </div>
        </div>

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-14 text-center rounded-2xl border border-dashed border-[var(--bento-border)] bg-white/[0.02]">
              <p className="text-sm font-semibold text-[var(--text-muted)]">{t('noHistoryFound')}</p>
            </div>
          ) : (
            filtered.map((job) => (
              <div
                key={job._id}
                className="rounded-2xl border border-[var(--bento-border)] bg-[var(--bento-surface-mid)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/20 transition"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-sm text-[var(--text-main)] truncate">{job.customer?.name || 'Customer'}</p>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.12em] ${STATUS_BADGE[job.status] || STATUS_BADGE.cancelled}`}>
                      {statusLabels[job.status] || job.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--text-muted)] truncate">
                    {format(new Date(job.date), 'MMM dd, yyyy · hh:mm a')} · {job.address}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="font-poppins font-black text-base text-[var(--text-main)]">
                    ৳{Number(job.estimatedPrice || 0).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectBooking(job)}
                    className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-white/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--text-main)]"
                  >
                    <Eye size={13} /> {t('viewDetails')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkerHistoryModal;
