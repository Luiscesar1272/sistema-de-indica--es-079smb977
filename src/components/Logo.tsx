import React from 'react'

interface LogoProps {
  className?: string
  showText?: boolean
  textSize?: string
  textClassName?: string
}

export const Logo: React.FC<LogoProps> = ({
  className = 'w-10 h-10',
  showText = false,
  textClassName = 'text-lg font-bold',
}) => {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 500 500"
        className={className}
        aria-label="Sistema de Indicações Logo"
      >
        <defs>
          <linearGradient id="logoBlueRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="logoBlueNode" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0f3c9e" />
          </linearGradient>
          <linearGradient id="logoGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#65a30d" />
            <stop offset="100%" stopColor="#4d7c0f" />
          </linearGradient>
          <linearGradient id="logoBrightGreenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#65a30d" />
          </linearGradient>
        </defs>

        <g>
          {/* Blue Ring */}
          <path
            d="M 150,260 A 130,130 0 1,1 350,260"
            fill="none"
            stroke="url(#logoBlueRing)"
            strokeWidth="26"
            strokeLinecap="round"
          />

          {/* Bar Chart */}
          <rect x="190" y="235" width="22" height="30" rx="5" fill="url(#logoGreenGrad)" />
          <rect x="222" y="210" width="22" height="55" rx="5" fill="url(#logoGreenGrad)" />
          <rect x="254" y="185" width="22" height="80" rx="5" fill="url(#logoGreenGrad)" />
          <rect x="286" y="150" width="22" height="115" rx="5" fill="url(#logoGreenGrad)" />

          {/* Arrow */}
          <path
            d="M 185,220 Q 240,180 320,120"
            fill="none"
            stroke="url(#logoBrightGreenGrad)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="328,110 300,120 320,140" fill="url(#logoBrightGreenGrad)" />

          {/* Gift Box */}
          <g transform="translate(210, 260)">
            <rect x="0" y="20" width="80" height="55" rx="8" fill="url(#logoGreenGrad)" />
            <rect x="-4" y="10" width="88" height="16" rx="4" fill="url(#logoBrightGreenGrad)" />
            <rect x="33" y="10" width="14" height="65" fill="#ffffff" opacity="0.95" />
            <rect x="0" y="38" width="80" height="12" fill="#ffffff" opacity="0.95" />
            <path d="M 40,10 C 20,-12 10,8 35,10 Z" fill="url(#logoBrightGreenGrad)" />
            <path d="M 40,10 C 60,-12 70,8 45,10 Z" fill="url(#logoBrightGreenGrad)" />
            <circle cx="40" cy="10" r="5" fill="#ffffff" />
          </g>

          {/* Top Node */}
          <g transform="translate(250, 100)">
            <circle cx="0" cy="0" r="32" fill="url(#logoBlueNode)" />
            <circle cx="0" cy="-7" r="10" fill="#ffffff" />
            <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
          </g>

          {/* Left Node */}
          <g transform="translate(145, 260)">
            <circle cx="0" cy="0" r="32" fill="url(#logoBlueNode)" />
            <circle cx="0" cy="-7" r="10" fill="#ffffff" />
            <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
          </g>

          {/* Right Node */}
          <g transform="translate(355, 260)">
            <circle cx="0" cy="0" r="32" fill="url(#logoBlueNode)" />
            <circle cx="0" cy="-7" r="10" fill="#ffffff" />
            <path d="M -18,18 C -18,7 18,7 18,18 Z" fill="#ffffff" />
          </g>
        </g>
      </svg>

      {showText && (
        <span className={textClassName}>
          <span className="text-blue-900">Sistema de </span>
          <span className="text-lime-600">Indicações</span>
        </span>
      )}
    </div>
  )
}
export default Logo
