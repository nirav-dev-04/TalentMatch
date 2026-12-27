export function ProductAnimationBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
      {/* Soft warm-white to mint radial depth */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FFFFFF] via-[#F7F7F2] to-[#E8F3ED]/80" />
      <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#14966D]/10 blur-3xl" />
      <div className="absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-[#075E46]/10 blur-3xl" />

      {/* Subtle architectural dot matrix */}
      <svg className="absolute inset-0 h-full w-full opacity-40" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="tm-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#075E46" fillOpacity="0.18" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tm-dot-grid)" />
      </svg>

      {/* Restrained SVG connecting arcs radiating from center */}
      <svg
        viewBox="0 0 600 480"
        fill="none"
        className="hidden md:block absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        <path
          d="M140 120 Q 240 180 300 240"
          stroke="#075E46"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M460 120 Q 360 180 300 240"
          stroke="#14966D"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M140 360 Q 240 300 300 240"
          stroke="#075E46"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M460 360 Q 360 300 300 240"
          stroke="#D5B77B"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      </svg>
    </div>
  );
}
