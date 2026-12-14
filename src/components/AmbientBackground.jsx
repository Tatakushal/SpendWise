export default function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#FFFDF5] dark-bg-canvas">
      {/* Subtle architectural dot grid */}
      <div
        className="ambient-dot-grid absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(#111111 1.2px, transparent 1.2px)',
          backgroundSize: '26px 26px',
        }}
      />
      {/* Gentle pastel corner glows */}
      <div className="absolute -top-24 -right-24 w-[340px] h-[340px] rounded-full bg-[#FFD84D]/18 blur-3xl" />
      <div className="absolute bottom-[-80px] -left-24 w-[320px] h-[320px] rounded-full bg-[#00D67D]/12 blur-3xl" />
    </div>
  );
}
