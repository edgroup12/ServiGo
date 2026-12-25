import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, MapPin, CreditCard, AlertCircle, ChevronLeft, CheckCircle2, ArrowRight, Zap, Clock } from 'lucide-react';
import api from '../services/api';
import AmbientBackground from '../components/AmbientBackground';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';
import { ErrorState, LoadingState } from '../components/AsyncState';

const HOUR_OPTIONS = [1, 2, 3, 4, 6, 8];

const Booking = () => {
  const { workerId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, categoryLabel } = useLanguage();
  const [worker, setWorker] = useState(null);
  const [loadingWorker, setLoadingWorker] = useState(true);
  const [workerError, setWorkerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    date: '',
    time: '',
    address: '',
    description: '',
    estimatedHours: 2
  });

  const fetchWorker = useCallback(async () => {
    try {
      const res = await api.get(`/workers/${workerId}`);
      setWorker(res.data);
      setWorkerError('');
    } catch (requestError) {
      console.error('Error fetching worker', requestError);
      setWorkerError('This professional could not be loaded. They may no longer be available.');
    } finally {
      setLoadingWorker(false);
    }
  }, [workerId]);

  useEffect(() => {
    const request = window.setTimeout(fetchWorker, 0);
    return () => window.clearTimeout(request);
  }, [fetchWorker]);

  const retryWorker = () => {
    setLoadingWorker(true);
    setWorkerError('');
    fetchWorker();
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const bookingDate = new Date(`${formData.date}T${formData.time}`);
      if (Number.isNaN(bookingDate.getTime()) || bookingDate <= new Date()) {
        toast('Please select a valid future date and time.', 'error');
        return;
      }

      const bookingData = {
        worker: workerId,
        date: bookingDate,
        address: formData.address.trim(),
        description: formData.description.trim(),
        estimatedHours: formData.estimatedHours,
        paymentMethod: 'Cash'
      };

      await api.post('/bookings', bookingData);
      toast('Booking request created successfully.', 'success');
      navigate('/customer-dashboard');
    } catch (error) {
      toast(error.response?.data?.message || 'Failed to create booking. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingWorker) return <LoadingState message="Loading booking details..." />;
  if (workerError) {
    return (
      <div className="min-h-[calc(100dvh-65px)] relative bg-[var(--bg-color)] px-4 py-24">
        <AmbientBackground variant="page" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <ErrorState message={workerError} onRetry={retryWorker} />
        </div>
      </div>
    );
  }
  if (!worker) return null;

  const rawCategoryName = worker.category?.name || 'Service';
  const categoryName = categoryLabel(worker.category) || rawCategoryName;
  const issuePlaceholder = `Describe the ${rawCategoryName === 'AC Service' ? 'AC service' : rawCategoryName.toLowerCase()} issue or task needed...`;
  const hourLabel = (hrs) => (hrs === 1 && t('hrs') === 'hrs' ? '1 hr' : `${hrs} ${t('hrs')}`);
  const estimatedTotal = Number(worker.pricePerHour || 0) * formData.estimatedHours;

  return (
    <div className="min-h-[calc(100dvh-65px)] pb-16 relative overflow-x-clip bg-[var(--bg-color)]">
      <AmbientBackground variant="page" />

      <div className="relative z-10 container mx-auto max-w-5xl px-3 sm:px-4 pt-5 sm:pt-7">
        {/* Sculpted Bento Header */}
        <section
          className="anim-panel bento-hero-surface p-5 sm:p-7 mb-6 overflow-hidden"
          style={{ '--delay': '30ms' }}
        >
          <div className="halftone-wave opacity-50" aria-hidden="true" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                to={`/worker/${worker._id}`}
                className="btn-liquid inline-flex items-center gap-1.5 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-main)] mb-3"
              >
                <ChevronLeft size={14} /> {t('backToProfile')}
              </Link>
              <h1 className="font-poppins text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-main)]">
                <span className="anim-mask-line">
                  <span className="anim-mask-inner" style={{ '--delay': '80ms' }}>
                    {t('secureBooking')}
                  </span>
                </span>
              </h1>
              <div className="mt-2 h-1 w-20 rounded-full progress-lime" />
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#b8ff57]/30 bg-[#b8ff57]/10 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#b8ff57]">
              <span className="w-2 h-2 rounded-full bg-[#b8ff57] anim-pulse-lime" />
              {t('payAfterService')}
            </span>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Booking Form */}
          <div className="lg:col-span-2 anim-panel" style={{ '--delay': '90ms' }}>
            <form
              onSubmit={handleSubmit}
              className="rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_24px_60px_rgba(0,0,0,0.32)] p-6 sm:p-8 space-y-7"
            >
              <div>
                <h2 className="text-sm font-black text-[var(--text-main)] mb-3.5 font-poppins flex items-center gap-2 uppercase tracking-[0.16em]">
                  <CheckCircle2 size={17} className="text-[#b8ff57]" /> {t('jobDetails')}
                </h2>
                <label htmlFor="booking-description" className="block text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] mb-2 ml-1">
                  {t('describeProblem')}
                </label>
                <textarea
                  id="booking-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows="3"
                  className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl p-4 focus:ring-2 focus:ring-[#b8ff57]/25 focus:border-[#b8ff57]/60 outline-none transition text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] resize-none font-medium"
                  placeholder={issuePlaceholder}
                />
              </div>

              <div>
                <h2 className="text-sm font-black text-[var(--text-main)] mb-3.5 font-poppins flex items-center gap-2 uppercase tracking-[0.16em]">
                  <MapPin size={17} className="text-[#64f4c8]" /> {t('location')}
                </h2>
                <label htmlFor="booking-address" className="block text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] mb-2 ml-1">
                  {t('serviceAddress')}
                </label>
                <input
                  id="booking-address"
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl p-4 focus:ring-2 focus:ring-[#b8ff57]/25 focus:border-[#b8ff57]/60 outline-none transition text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] font-medium"
                  placeholder="House, Road, Area, City"
                />
              </div>

              <div>
                <h2 className="text-sm font-black text-[var(--text-main)] mb-3.5 font-poppins flex items-center gap-2 uppercase tracking-[0.16em]">
                  <Calendar size={17} className="text-[#b8ff57]" /> {t('schedule')}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="booking-date" className="block text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] mb-2 ml-1">
                      {t('date')}
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleChange}
                      required
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl p-4 focus:ring-2 focus:ring-[#b8ff57]/25 focus:border-[#b8ff57]/60 outline-none transition text-sm text-[var(--text-main)] font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="booking-time" className="block text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] mb-2 ml-1">
                      {t('time')}
                    </label>
                    <input
                      id="booking-time"
                      type="time"
                      name="time"
                      value={formData.time}
                      onChange={handleChange}
                      required
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl p-4 focus:ring-2 focus:ring-[#b8ff57]/25 focus:border-[#b8ff57]/60 outline-none transition text-sm text-[var(--text-main)] font-semibold"
                    />
                  </div>
                </div>

                {/* Dynamic Duration Picker */}
                <div className="mt-5">
                  <p className="flex items-center gap-1.5 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] mb-2.5 ml-1">
                    <Clock size={12} className="text-[#64f4c8]" /> {t('estimatedHours')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {HOUR_OPTIONS.map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, estimatedHours: hrs }))}
                        className={`bento-chip px-4 py-2 text-xs font-black ${
                          formData.estimatedHours === hrs ? 'bento-chip-active' : ''
                        }`}
                      >
                        {hourLabel(hrs)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-black text-[var(--text-main)] mb-3.5 font-poppins flex items-center gap-2 uppercase tracking-[0.16em]">
                  <CreditCard size={17} className="text-[#64f4c8]" /> {t('paymentMethod')}
                </h2>
                <div className="rounded-2xl border border-[#b8ff57]/30 bg-[#b8ff57]/10 p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs font-black uppercase tracking-[0.16em] text-[var(--text-main)]">{t('cashOnCompletion')}</span>
                    <span className="mt-1 block text-xs text-[var(--text-secondary)]">{t('onlinePaymentsPaused')}</span>
                  </div>
                  <span className="pill-lime-solid inline-flex h-6 w-6 items-center justify-center rounded-full shrink-0">
                    <CheckCircle2 size={14} />
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-liquid group w-full flex items-center justify-center gap-2 bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] font-black py-4 rounded-full text-xs uppercase tracking-[0.16em] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{submitting ? t('creatingBooking') : t('confirmBooking')}</span>
                {!submitting && <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />}
              </button>
            </form>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-1 lg:sticky lg:top-24 anim-panel" style={{ '--delay': '140ms' }}>
            <div className="bento-worker-lime-lip overflow-hidden">
              <div className="bento-worker-body p-6">
                <h2 className="text-sm font-black mb-5 font-poppins uppercase tracking-[0.16em] opacity-85">{t('serviceSummary')}</h2>

                <div className="flex items-center gap-3.5 mb-6 bg-white/[0.04] p-3.5 rounded-2xl border border-white/10">
                  <img
                    src={worker.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name)}&background=262830&color=f4f5f7`}
                    alt={worker.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-black font-poppins tracking-tight truncate">{worker.name}</h3>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-60 truncate">{categoryName}</p>
                  </div>
                </div>

                <div className="space-y-3 text-sm mb-6 border-b border-white/10 pb-5">
                  <div className="flex justify-between font-bold">
                    <span className="opacity-60 uppercase tracking-[0.14em] text-[10px]">{t('hourlyRate')}</span>
                    <span>৳{Number(worker.pricePerHour || 0).toLocaleString()}{t('perHr')}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span className="opacity-60 uppercase tracking-[0.14em] text-[10px]">{t('estimatedHours')}</span>
                    <span>{hourLabel(formData.estimatedHours)}</span>
                  </div>
                  <div className="flex items-start gap-2.5 bg-white/[0.04] border border-white/10 p-3.5 rounded-2xl mt-3">
                    <AlertCircle size={15} className="mt-0.5 shrink-0 text-[#64f4c8]" />
                    <span className="text-xs leading-relaxed opacity-75">
                      {t('bookingDisclaimer')}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-baseline">
                  <span className="opacity-55 font-black uppercase tracking-[0.14em] text-[10px]">{t('estimatedTotal')}</span>
                  <span className="text-3xl font-black font-poppins tracking-tight">
                    ৳{estimatedTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="px-6 py-2.5 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em]">
                <span className="inline-flex items-center gap-1.5">
                  <Zap size={12} /> {t('instantRequest')}
                </span>
                <span>Cash</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Booking;
