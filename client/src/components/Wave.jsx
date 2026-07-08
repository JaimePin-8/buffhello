// Divisor ondulado tipo "borde de charola"
export default function Wave({ fill = '#faf3e3', flip = false, className = '' }) {
  return (
    <div className={`${flip ? 'rotate-180' : ''} ${className} leading-[0]`} aria-hidden="true">
      <svg viewBox="0 0 1440 70" preserveAspectRatio="none" className="w-full h-[40px] md:h-[64px] block">
        <path
          d="M0,40 C120,70 240,10 360,35 C480,60 600,15 720,35 C840,55 960,10 1080,30 C1200,50 1320,20 1440,40 L1440,70 L0,70 Z"
          fill={fill}
        />
      </svg>
    </div>
  )
}
