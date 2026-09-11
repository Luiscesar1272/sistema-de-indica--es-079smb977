import React from 'react'
import logoSrc from '@/assets/logo-sistema-de-indicacoes-oficial-2-a03d5.png'

interface LogoProps {
  className?: string
  showText?: boolean
  textSize?: string
  textClassName?: string
  alt?: string
}

export const Logo: React.FC<LogoProps> = ({
  className = 'w-10 h-10',
  showText = false,
  textClassName = 'text-lg font-bold',
  alt = 'Sistema de Indicações',
}) => {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={logoSrc}
        alt={alt}
        className={`${className} object-contain rounded-sm select-none pointer-events-none`}
        loading="eager"
      />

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
