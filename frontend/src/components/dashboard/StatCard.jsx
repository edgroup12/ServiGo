import { TrendingUp } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, trend, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`anim-panel rounded-[1.5rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] p-5 sm:p-6 group relative overflow-hidden transition-all duration-300 hover:border-white/25 hover:-translate-y-1 ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''}`}
    >
      <div className="flex justify-between items-start mb-5">
        <div className="btn-liquid p-2.5 rounded-2xl bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)]">
          <Icon size={20} className="transition-transform duration-300 group-hover:scale-110" />
        </div>
        {trend && (
          <div className="inline-flex items-center gap-1 rounded-full border border-[#b8ff57]/30 bg-[#b8ff57]/10 px-2.5 py-1 text-[10px] font-black text-[#b8ff57]">
            <TrendingUp size={11} />
            {trend}
          </div>
        )}
      </div>

      <div>
        <p className="text-[var(--text-muted)] text-[10px] font-black uppercase tracking-[0.18em] mb-1">{label}</p>
        <h3 className="text-3xl font-black text-[var(--text-main)] font-poppins tracking-tight tabular-nums">{value}</h3>
      </div>

      <div className="mt-5 h-2 w-full bg-white/10 rounded-full overflow-hidden p-0.5">
        <div
          className="h-full rounded-full progress-lime transition-all duration-700"
          style={{ width: onClick ? '88%' : '68%' }}
        />
      </div>
    </div>
  );
};

export default StatCard;
