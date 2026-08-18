import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import TaskTable from '../components/TaskTable'
import { projectsApi, estimationApi, tasksApi } from '../api/client'

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, accent }) {
  return (
    <div className="card p-4" style={{ borderLeft: `3px solid ${accent}` }}>
      <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</div>
      <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</div>
    </div>
  )
}

// ─── Estimation Tab ────────────────────────────────────────────────────────────
function EstimationTab({ project, onTasksGenerated }) {
  const [estimation, setEstimation]   = useState(null)
  const [loading, setLoading]         = useState(true)
  const [uploading, setUploading]     = useState(false)
  const [generating, setGenerating]   = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [error, setError]             = useState('')
  const [mode, setMode]               = useState('upload') // 'upload' | 'template'
  const [template, setTemplate]       = useState(null)

  useEffect(() => {
    estimationApi.get(project.id).then(res => {
      setEstimation(res.data)
      setLoading(false)
    })
    estimationApi.templatePreview(project.id)
      .then(res => setTemplate(res.data))
      .catch(() => setTemplate(null))
  }, [project.id])

  const handleGenerateFromTemplate = async () => {
    if (!confirm('Generate the full standard task list with blank hours? Any existing tasks for this project will be replaced.')) return
    setGenerating(true); setError('')
    try {
      const res = await estimationApi.generateFromTemplate(project.id)
      alert(`✅ ${res.data.message}`)
      onTasksGenerated()
    } catch (err) {
      setError(err.response?.data?.detail || 'Generation failed')
    } finally { setGenerating(false) }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true); setError('')
    try {
      const res = await estimationApi.upload(project.id, file)
      setUploadResult(res.data); setEstimation(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally { setUploading(false) }
  }

  const handleGenerate = async () => {
    setGenerating(true); setError('')
    try {
      const res = await estimationApi.generate(project.id)
      alert(`✅ ${res.data.message}`)
      onTasksGenerated()
    } catch (err) {
      setError(err.response?.data?.detail || 'Generation failed')
    } finally { setGenerating(false) }
  }

  if (loading) return <div style={{ color: 'var(--text-muted)' }} className="py-12 text-center">Loading…</div>

  const parsed = uploadResult?.data || estimation?.raw_data
  const areas  = uploadResult?.areas || estimation?.areas

  const Section = ({ title, children }) => (
    <div className="card p-6">
      <h3 className="font-semibold text-sm mb-5 flex items-center gap-2" style={{ color: 'var(--text-subtle)', letterSpacing: '0.04em', textTransform: 'uppercase', fontSize: '11px' }}>
        {title}
      </h3>
      {children}
    </div>
  )

  const ModeButton = ({ value, title, desc }) => {
    const active = mode === value
    return (
      <button onClick={() => { setMode(value); setError('') }}
        className="flex-1 text-left rounded-xl p-4 transition-all"
        style={{
          border: `1px solid ${active ? 'var(--teal)' : 'var(--border)'}`,
          background: active ? 'rgba(20,184,166,0.06)' : 'transparent',
        }}>
        <div className="font-semibold text-sm mb-0.5" style={{ color: active ? 'var(--teal-bright)' : 'var(--text-primary)' }}>{title}</div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</div>
      </button>
    )
  }

  return (
    <div className="space-y-4">
      {/* Source mode selector */}
      <div className="flex gap-3">
        <ModeButton value="upload" title="Upload Estimation File"
          desc="Import a project-specific .xlsx/.xlsm with estimated hours." />
        <ModeButton value="template" title="Generate from Template"
          desc="Build the full standard task list from scratch — blank hours." />
      </div>

      {/* ── Template mode ────────────────────────────────────────────────── */}
      {mode === 'template' && (
        <Section title="Generate Standard Task List from Template">
          {template?.found ? (
            <>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                Generates the complete standard Sanveo task list directly from{' '}
                <code style={{ background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: '4px', color: 'var(--teal-bright)', fontSize: '12px' }}>{template.template_file}</code>{' '}
                — every system and all default areas, with <strong>blank estimated hours</strong> for you to fill in. Delete any tasks that don't apply to this project. Existing tasks will be replaced.
              </p>

              <div className="mb-5">
                <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Areas / Levels
                </p>
                <div className="flex flex-wrap gap-2">
                  {(template.areas || []).map(a => (
                    <span key={a} className="text-sm px-3 py-1 rounded-full font-medium"
                      style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--teal-bright)', border: '1px solid rgba(20,184,166,0.2)' }}>
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-5">
                <StatCard label="Modeling Tasks"     value={template.modeling_task_count}     accent="#6366f1" />
                <StatCard label="Coordination Tasks" value={template.coordination_task_count} accent="#fb923c" />
                <StatCard label="Shop Drawing Types" value={template.shop_drawing_count}      accent="#f472b6" />
              </div>

              <button onClick={handleGenerateFromTemplate} disabled={generating} className="btn-teal px-5 py-2.5 text-sm flex items-center gap-2">
                {generating ? <><span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span> Generating…</> : <>⚡ Generate Full Task List</>}
              </button>
              {error && <p className="text-red-400 text-sm mt-3">⚠ {error}</p>}
            </>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No standard template file was found in the project folder
              {template?.template_dir && <> (<code style={{ fontSize: '12px' }}>{template.template_dir}</code>)</>}.
              Add an estimation template spreadsheet there, or use the upload option.
            </p>
          )}
        </Section>
      )}

      {/* ── Upload mode ──────────────────────────────────────────────────── */}
      {mode === 'upload' && (<>
      {/* Upload */}
      <Section title="Step 1 — Upload Estimation Spreadsheet">
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          Upload your estimation <code style={{ background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: '4px', color: 'var(--teal-bright)', fontSize: '12px' }}>.xlsx</code> or <code style={{ background: 'var(--bg-elevated)', padding: '1px 6px', borderRadius: '4px', color: 'var(--teal-bright)', fontSize: '12px' }}>.xlsm</code> file matching the standard Sanveo estimation template.
        </p>
        <label
          className="flex flex-col items-center justify-center cursor-pointer transition-all duration-200 rounded-xl p-8"
          style={{
            border: `2px dashed ${uploading ? 'var(--teal)' : 'var(--border-bright)'}`,
            background: uploading ? 'rgba(20,184,166,0.05)' : 'transparent',
          }}
          onMouseEnter={e => { if (!uploading) e.currentTarget.style.borderColor = 'var(--teal-dim)' }}
          onMouseLeave={e => { if (!uploading) e.currentTarget.style.borderColor = 'var(--border-bright)' }}
        >
          <input type="file" accept=".xlsx,.xlsm" className="hidden" onChange={handleFileUpload} disabled={uploading} />
          <div className="text-3xl mb-2">{uploading ? '⏳' : '📂'}</div>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {uploading ? 'Parsing file…' : 'Click to upload estimation file'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Supports .xlsx and .xlsm</p>
        </label>
        {error && <p className="text-red-400 text-sm mt-3">⚠ {error}</p>}
      </Section>

      {/* Preview */}
      {parsed && (
        <Section title="Parsed Estimation Preview">
          {areas && (
            <div className="mb-5">
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Areas / Levels Detected
              </p>
              <div className="flex flex-wrap gap-2">
                {areas.map(a => (
                  <span key={a} className="text-sm px-3 py-1 rounded-full font-medium"
                    style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--teal-bright)', border: '1px solid rgba(20,184,166,0.2)' }}>
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <StatCard label="Modeling Tasks"     value={Object.keys(parsed.modeling_tasks || {}).length}     accent="#6366f1" />
            <StatCard label="Coordination Tasks" value={Object.keys(parsed.coordination_tasks || {}).length} accent="#fb923c" />
            <StatCard label="Shop Drawing Types" value={Object.keys(parsed.shop_drawings || {}).length}      accent="#f472b6" />
            <StatCard label="Total Areas"        value={(parsed.areas || []).length}                         accent="#14b8a6" />
          </div>

          {/* Modeling table */}
          <details className="mb-3">
            <summary className="cursor-pointer text-sm font-medium mb-2 select-none" style={{ color: 'var(--text-subtle)' }}>
              Active modeling tasks ({Object.entries(parsed.modeling_tasks || {}).filter(([,v]) => Object.values(v.hours_by_area).some(h => h > 0)).length})
            </summary>
            <div className="mt-3 overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-elevated)' }}>
                    {['Code', 'Task', ...(parsed.areas || [])].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: h === 'Code' || h === 'Task' ? 'left' : 'center', color: 'var(--text-muted)', fontWeight: '600', borderBottom: '1px solid var(--border)' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(parsed.modeling_tasks || {})
                    .filter(([,v]) => Object.values(v.hours_by_area).some(h => h > 0))
                    .map(([code, info]) => (
                      <tr key={code} style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '7px 12px', fontFamily: 'monospace', color: 'var(--teal-bright)' }}>{code}</td>
                        <td style={{ padding: '7px 12px', color: 'var(--text-primary)' }}>{info.name}</td>
                        {(parsed.area_codes || []).map(ac => (
                          <td key={ac} style={{ padding: '7px 12px', textAlign: 'center', fontWeight: info.hours_by_area[ac] > 0 ? '600' : '400', color: info.hours_by_area[ac] > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                            {info.hours_by_area[ac] > 0 ? info.hours_by_area[ac] : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>

          {/* Shop drawings table */}
          <details>
            <summary className="cursor-pointer text-sm font-medium select-none" style={{ color: 'var(--text-subtle)' }}>
              Active shop drawing types ({Object.entries(parsed.shop_drawings || {}).filter(([,v]) => v.total_hours > 0).length})
            </summary>
            <div className="mt-3 overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-elevated)' }}>
                    {['Code', 'Type', 'Hrs/Sheet', 'Total Hrs'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: '600', borderBottom: '1px solid var(--border)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(parsed.shop_drawings || {})
                    .filter(([,v]) => v.total_hours > 0)
                    .map(([code, info]) => (
                      <tr key={code} style={{ borderBottom: '1px solid var(--border)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '7px 12px', fontFamily: 'monospace', color: '#f472b6' }}>{code}</td>
                        <td style={{ padding: '7px 12px', color: 'var(--text-primary)' }}>{info.name}</td>
                        <td style={{ padding: '7px 12px', color: 'var(--text-muted)' }}>{info.hours_per_sheet}</td>
                        <td style={{ padding: '7px 12px', fontWeight: '600', color: 'var(--text-primary)' }}>{info.total_hours}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>
        </Section>
      )}

      {/* Generate */}
      {parsed && (
        <Section title="Step 2 — Generate Task List">
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            Applies the standard Sanveo task template rules — per-area tasks, dependency chains, and shop drawing subtasks.
            Any previously generated tasks will be replaced.
          </p>
          <button onClick={handleGenerate} disabled={generating} className="btn-teal px-5 py-2.5 text-sm flex items-center gap-2">
            {generating ? <><span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span> Generating…</> : <>⚡ Generate Task List</>}
          </button>
        </Section>
      )}
      </>)}
    </div>
  )
}

// ─── Tasks Tab ─────────────────────────────────────────────────────────────────
function TasksTab({ project, refreshKey }) {
  const [tasks, setTasks]   = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats]   = useState(null)
  const [filters, setFilters] = useState({ task_type: '', area: '', search: '' })

  const loadTasks = useCallback(() => {
    const params = {}
    if (filters.task_type) params.task_type = filters.task_type
    if (filters.area)      params.area      = filters.area
    if (filters.search)    params.search    = filters.search
    Promise.all([
      tasksApi.list(project.id, params),
      tasksApi.stats(project.id),
    ]).then(([tRes, sRes]) => {
      setTasks(tRes.data); setStats(sRes.data); setLoading(false)
    })
  }, [project.id, filters])

  useEffect(() => { setLoading(true); loadTasks() }, [loadTasks, refreshKey])

  const totalHours = tasks.reduce((s, t) => s + (t.estimated_hours || 0), 0)

  const TYPE_ACCENT = {
    'Project Support': '#22d3ee',
    'Modeling':        '#a78bfa',
    'Coordination':    '#fb923c',
    'Shop Drawings':   '#f472b6',
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      {stats?.by_type?.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stats.by_type.map(t => (
            <StatCard
              key={t.task_type}
              label={t.task_type}
              value={`${t.count} · ${t.total_hours.toFixed(1)}h`}
              accent={TYPE_ACCENT[t.task_type] || '#64748b'}
            />
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card px-4 py-3 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="Search tasks…"
          className="px-3 py-1.5 text-sm w-44"
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
        />
        <select className="px-3 py-1.5 text-sm" value={filters.task_type}
          onChange={e => setFilters(f => ({ ...f, task_type: e.target.value }))}>
          <option value="">All Types</option>
          {['Project Support', 'Modeling', 'Coordination', 'Shop Drawings'].map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {stats?.areas?.length > 0 && (
          <select className="px-3 py-1.5 text-sm" value={filters.area}
            onChange={e => setFilters(f => ({ ...f, area: e.target.value }))}>
            <option value="">All Areas</option>
            {stats.areas.map(a => <option key={a}>{a}</option>)}
          </select>
        )}
        <div className="ml-auto text-sm" style={{ color: 'var(--text-muted)' }}>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{tasks.length}</span> tasks ·{' '}
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{totalHours.toFixed(1)}</span> hrs
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center" style={{ color: 'var(--text-muted)' }}>Loading…</div>
      ) : (
        <TaskTable
          tasks={tasks}
          projectId={project.id}
          onTaskUpdated={updated => setTasks(ts => ts.map(t => t.id === updated.id ? updated : t))}
        />
      )}
    </div>
  )
}

// ─── Export Tab ────────────────────────────────────────────────────────────────
function ExportTab({ project }) {
  const [busy, setBusy] = useState('')

  const run = async (kind, fn) => {
    setBusy(kind)
    try { await fn(project.id) }
    catch { alert('Export failed') }
    finally { setBusy('') }
  }

  const ExportCard = ({ icon, title, desc, onClick, btnLabel, loading, btnStyle }) => (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl">{icon}</span>
        <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      </div>
      <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>{desc}</p>
      <button onClick={onClick} disabled={loading} style={btnStyle}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all">
        {loading ? 'Building file…' : <>⬇ {btnLabel}</>}
      </button>
    </div>
  )

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
      <ExportCard
        icon="📊" title="Excel (.xlsx)"
        desc="Zoho Task Template format — a Tasks sheet plus a Summary sheet. Ready to import into your project management system."
        onClick={() => run('xlsx', tasksApi.exportXlsx)} loading={busy === 'xlsx'}
        btnLabel="Download Excel"
        btnStyle={{ background: 'var(--teal)', color: '#0b1120', boxShadow: '0 0 0 0 transparent', transition: 'box-shadow 0.2s' }}
      />
      <ExportCard
        icon="🗂️" title="JSON"
        desc="Full structured task list with project info and summary stats. Useful for Airtable, custom integrations, or other tools."
        onClick={() => run('json', tasksApi.exportJson)} loading={busy === 'json'}
        btnLabel="Download JSON"
        btnStyle={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-bright)' }}
      />
    </div>
  )
}

// ─── Main Project Page ─────────────────────────────────────────────────────────
export default function ProjectPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject]     = useState(null)
  const [loading, setLoading]     = useState(true)
  const [activeTab, setActiveTab] = useState('estimation')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    projectsApi.get(id)
      .then(res => { setProject(res.data); setLoading(false) })
      .catch(() => navigate('/'))
  }, [id])

  if (loading) return (
    <Layout>
      <div className="flex justify-center py-24" style={{ color: 'var(--text-muted)' }}>Loading…</div>
    </Layout>
  )

  const TABS = [
    { key: 'estimation', label: 'Estimation' },
    { key: 'tasks',      label: 'Task List' },
    { key: 'export',     label: 'Export' },
  ]

  return (
    <Layout breadcrumbs={[
      { label: 'Projects', href: '/' },
      { label: project.project_number ? `${project.project_number} — ${project.name}` : project.name },
    ]}>

      {/* Project header */}
      <div className="mb-7">
        <div className="flex items-center gap-3">
          {project.project_number && (
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded"
              style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--teal-bright)', border: '1px solid rgba(20,184,166,0.2)' }}>
              {project.project_number}
            </span>
          )}
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {project.name}
          </h1>
        </div>
        {project.description && (
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{project.description}</p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
        {TABS.map((tab, i) => {
          const active = activeTab === tab.key
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className="px-4 py-2.5 text-sm font-medium transition-colors relative"
              style={{
                color: active ? 'var(--teal-bright)' : 'var(--text-muted)',
                background: 'transparent',
                borderBottom: active ? '2px solid var(--teal)' : '2px solid transparent',
                marginBottom: '-1px',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.color = 'var(--text-subtle)' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.color = 'var(--text-muted)' }}
            >
              <span style={{ marginRight: '6px', fontSize: '11px', opacity: 0.6 }}>{i + 1}</span>
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'estimation' && (
        <EstimationTab project={project} onTasksGenerated={() => { setRefreshKey(k => k + 1); setActiveTab('tasks') }} />
      )}
      {activeTab === 'tasks' && (
        <TasksTab project={project} refreshKey={refreshKey} />
      )}
      {activeTab === 'export' && (
        <ExportTab project={project} />
      )}
    </Layout>
  )
}
