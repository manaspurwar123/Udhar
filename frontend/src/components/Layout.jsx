import { Link, NavLink } from 'react-router-dom'

const navLinkClass = ({ isActive }) =>
  [
    'rounded-full px-4 py-2 text-sm font-medium transition',
    isActive
      ? 'bg-cyan-400 text-slate-950 shadow-soft'
      : 'text-slate-300 hover:bg-slate-700/50 hover:text-white',
  ].join(' ')

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-ledger-glow text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-700/70 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex flex-col leading-none">
            <span className="text-xl font-black tracking-tight text-white">Udhar</span>
            <span className="text-xs uppercase tracking-[0.3em] text-slate-400">
              Ledger for small shops
            </span>
          </Link>

          <nav className="flex items-center gap-2 overflow-x-auto pb-1">
            <NavLink to="/" className={navLinkClass} end>
              Dashboard
            </NavLink>
            <NavLink to="/customers/new" className={navLinkClass}>
              Add Customer
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Products
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  )
}
