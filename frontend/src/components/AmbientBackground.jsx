/**
 * Pure-CSS GPU-accelerated ambient animated background.
 * Variants:
 *  - "hero":   clipped inside a rounded Bento hero surface (preserves seamless outer notches)
 *  - "page":   fixed viewport backdrop for inner pages (All Services, Worker Profile, Login)
 *  - "banner": cinematic cover header for Worker Profile hero stage
 */
const AmbientBackground = ({ variant = 'hero', className = '' }) => {
  const wrapperClass =
    variant === 'page'
      ? 'ambient-stage ambient-stage-page'
      : variant === 'banner'
        ? 'ambient-stage ambient-stage-banner'
        : 'ambient-stage ambient-stage-hero';

  return (
    <div className={`${wrapperClass} ${className}`} aria-hidden="true">
      {/* Subtle architectural micro-grid */}
      <div className="ambient-grid" />

      {/* Drifting volumetric liquid-light orbs */}
      <div className="ambient-orb ambient-orb-ember" />
      <div className="ambient-orb ambient-orb-lime" />
      <div className="ambient-orb ambient-orb-slate" />

      {/* Dual-phase flowing halftone dot wave */}
      <div className="halftone-wave" />

      {/* Delicate rotating orbital ring (hero & banner only for clean focus) */}
      {variant !== 'page' && (
        <>
          <div className="ambient-orbit ambient-orbit-outer" />
          <div className="ambient-orbit ambient-orbit-inner" />
        </>
      )}

      {/* Slow sweeping diagonal specular sheen */}
      <div className="ambient-sheen" />
    </div>
  );
};

export default AmbientBackground;
