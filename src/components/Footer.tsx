import React from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo'

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-slate-900 text-slate-300 py-10 px-6 border-t border-slate-800 print:hidden mt-auto">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-center text-center md:text-left">
        {/* Brand & Logo */}
        <div className="flex flex-col items-center md:items-start gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-lg flex items-center justify-center shadow-sm">
              <Logo className="w-10 h-10" />
            </div>
            <span className="font-bold text-xl text-white tracking-tight">
              Sistema de <span className="text-lime-500">Indicações</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
            Plataforma oficial de recompensas e gestão de indicações.
          </p>
        </div>

        {/* Contact Info */}
        <div className="flex flex-col items-center md:items-start gap-2 text-sm text-slate-400">
          <h4 className="text-white font-semibold mb-1 text-xs uppercase tracking-wider">
            Contato & Suporte
          </h4>
          <p className="flex items-center gap-2">
            <span className="text-lime-500 font-bold">E-mail:</span>{' '}
            suporte@sistemadeindicacoes.com.br
          </p>
          <p className="flex items-center gap-2">
            <span className="text-lime-500 font-bold">WhatsApp:</span> (11) 99486-5738
          </p>
        </div>

        {/* Institutional info */}
        <div className="flex flex-col items-center md:items-end gap-2 text-xs text-slate-400">
          <Link to="/sobre" className="hover:text-lime-400 transition-colors">
            Sobre o Programa
          </Link>
          <p>© {new Date().getFullYear()} Sistema de Indicações. Todos os direitos reservados.</p>
          <p className="text-slate-500">Tecnologia para crescimento e parcerias.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
