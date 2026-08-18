import { Link } from 'react-router-dom'
import { resetDemoData } from '../api/client'

function DemoControls() {
  const handleReset = () => {
    if (!confirm('Reset the demo back to its original sample projects and tasks?')) return
    resetDemoData()
    window.location.hash = '#/'
    window.location.reload()
  }
  return (
    <div className="ml-auto flex items-center gap-3">
      <span className="text-[10px] font-semibold px-2 py-1 rounded tracking-wider"
            style={{ background: 'rgba(251,146,60,0.12)', color: '#fb923c', border: '1px solid rgba(251,146,60,0.25)' }}>
        DEMO DATA
      </span>
      <button onClick={handleReset}
        className="text-xs transition-colors"
        style={{ color: 'var(--text-muted)' }}
        onMouseEnter={e => e.target.style.color = 'var(--teal-bright)'}
        onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
        title="Restore the original sample data">
        Reset demo
      </button>
    </div>
  )
}

export default function Layout({ children, breadcrumbs }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-base)' }}>

      {/* Top nav */}
      <header style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-screen-xl mx-auto px-6 h-14 flex items-center gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm"
                 style={{ background: 'var(--teal)', color: '#0b1120' }}>
              S
            </div>
            <span className="font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Sanveo
            </span>
            <span className="font-light text-sm" style={{ color: 'var(--text-muted)' }}>
              Task Planner
            </span>
          </Link>

          {/* Divider */}
          {breadcrumbs && <div className="w-px h-4" style={{ background: 'var(--border-bright)' }} />}

          {/* Breadcrumbs */}
          {breadcrumbs && (
            <nav className="flex items-center gap-1.5 text-sm">
              {breadcrumbs.map((crumb, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {i > 0 && (
                    <span style={{ color: 'var(--text-muted)' }}>/</span>
                  )}
                  {crumb.href ? (
                    <Link to={crumb.href}
                      className="transition-colors hover:opacity-90"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={e => e.target.style.color = 'var(--teal-bright)'}
                      onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span style={{ color: 'var(--text-primary)' }}>{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}

          <DemoControls />
        </div>
      </header>

      {/* Demo notice */}
      <div style={{ background: 'rgba(251,146,60,0.07)', borderBottom: '1px solid rgba(251,146,60,0.18)' }}>
        <div className="max-w-screen-xl mx-auto px-6 py-2 text-xs" style={{ color: '#fdba74' }}>
          Public demo — all projects and tasks are sample data. Edits are saved in your browser only
          and never leave this device. Uploading an estimation file returns the bundled sample parse.
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 max-w-screen-xl mx-auto w-full px-6 py-8">
        {children}
      </main>
    </div>
  )
}
