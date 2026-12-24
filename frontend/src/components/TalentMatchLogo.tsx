interface TalentMatchLogoProps {
  variant?: 'light' | 'dark';
  iconOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function TalentMatchLogo({
  variant = 'light',
  iconOnly = false,
  size = 'md',
  className = '',
}: TalentMatchLogoProps) {
  const iconDims =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const bgFill = variant === 'dark' ? '#0D8A62' : '#075E46';
  const wordmarkColor = variant === 'dark' ? 'text-white' : 'text-[#172B24]';
  const accentColor = variant === 'dark' ? 'text-[#D2AF70]' : 'text-[#075E46]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={bgFill} />
        <path
          d="M18 22H46M32 22V44"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M18 42L25 31L32 39L39 31L46 42"
          stroke="#D2AF70"
          strokeWidth="3.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="22" r="3" fill="#0D8A62" stroke="#FFFFFF" strokeWidth="2" />
      </svg>

      {!iconOnly && (
        <span className={`font-heading font-extrabold tracking-tight ${textSize} ${wordmarkColor}`}>
          Talent<span className={accentColor}>Match</span>
        </span>
      )}
    </span>
  );
}
