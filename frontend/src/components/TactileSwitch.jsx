const TactileSwitch = ({ checked, onChange, labelOn = 'ON', labelOff = 'OFF', ariaLabel = 'Toggle switch', disabled = false }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      className={`tactile-switch shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${checked ? 'tactile-switch-on' : ''}`}
    >
      <span className="tactile-switch-glow" aria-hidden="true" />
      <span
        className={`absolute text-[9px] font-black uppercase tracking-wider transition-opacity duration-200 pointer-events-none ${checked ? 'left-2.5 text-white/90 opacity-100' : 'left-2.5 opacity-0'}`}
      >
        {labelOn}
      </span>
      <span
        className={`absolute text-[9px] font-black uppercase tracking-wider transition-opacity duration-200 pointer-events-none ${checked ? 'right-2 opacity-0' : 'right-2 text-white/55 opacity-100'}`}
      >
        {labelOff}
      </span>
      <span className="tactile-switch-thumb" aria-hidden="true">
        <span className="tactile-switch-dots">
          <span /><span /><span />
          <span /><span /><span />
          <span /><span /><span />
        </span>
        <span className="w-4 h-4 rounded-full bg-white/30 border border-white/40 shrink-0" />
      </span>
    </button>
  );
};

export default TactileSwitch;
