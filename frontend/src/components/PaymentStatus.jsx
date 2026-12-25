import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import AmbientBackground from './AmbientBackground';
import { useLanguage } from '../context/LanguageContext';

const PaymentStatus = () => {
  const { status } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const configs = {
    success: {
      icon: CheckCircle2,
      iconWrap: 'bg-[#b8ff57]/15 border-[#b8ff57]/35 text-[#b8ff57]',
      title: t('paymentSuccess'),
      message: t('paymentSuccessDesc'),
      ring: 'bento-worker-lime-lip',
    },
    fail: {
      icon: XCircle,
      iconWrap: 'bg-red-500/15 border-red-400/35 text-red-400',
      title: t('paymentFailed'),
      message: t('paymentFailedDesc'),
      ring: 'rounded-[2rem] border border-red-400/30',
    },
    cancel: {
      icon: AlertTriangle,
      iconWrap: 'bg-amber-400/15 border-amber-400/35 text-amber-400',
      title: t('paymentCancelled'),
      message: t('paymentCancelledDesc'),
      ring: 'rounded-[2rem] border border-amber-400/30',
    },
    default: {
      icon: AlertTriangle,
      iconWrap: 'bg-white/10 border-[var(--bento-border)] text-[var(--text-muted)]',
      title: t('paymentUnknown'),
      message: t('paymentUnknownDesc'),
      ring: 'rounded-[2rem] border border-[var(--bento-border)]',
    },
  };

  const content = configs[status] || configs.default;
  const Icon = content.icon;

  return (
    <div className="min-h-[calc(100dvh-65px)] bg-[var(--bg-color)] relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <AmbientBackground variant="hero" />

      <div className={`anim-panel relative z-10 max-w-md w-full overflow-hidden shadow-[var(--glass-rim),0_30px_70px_rgba(0,0,0,0.45)] ${content.ring}`}>
        <div className={`${status === 'success' ? 'bento-worker-body' : 'bg-[var(--bento-surface)]'} p-8 sm:p-10 text-center`}>
          <div className={`anim-pop mx-auto mb-6 w-20 h-20 rounded-[1.75rem] border flex items-center justify-center ${content.iconWrap}`}>
            <Icon size={38} />
          </div>
          <h1 className="font-poppins text-3xl font-black tracking-tight text-[var(--text-main)] mb-3">
            {content.title}
          </h1>
          <p className="text-sm font-medium leading-relaxed text-[var(--text-secondary)] mb-8">
            {content.message}
          </p>
          <button
            type="button"
            onClick={() => navigate('/customer-dashboard')}
            className="btn-liquid group inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] px-7 py-3.5 text-xs font-black uppercase tracking-[0.16em]"
          >
            <span>{t('goToDashboard')}</span>
            <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
        {status === 'success' && (
          <div className="px-6 py-2.5 text-center text-[10px] font-black uppercase tracking-[0.18em]">
            {t('verified')}
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentStatus;
