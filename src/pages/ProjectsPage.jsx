import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { projectsApi } from '../api/client'

function ProjectCard({ project, onDelete }) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!confirm(`Delete "${project.name}"? All tasks will be removed.`)) return
    setDeleting(true)
    try {
      await projectsApi.delete(project.id)
      onDelete(project.id)
    } catch {
      alert('Failed to delete project')
      setDeleting(false)
    }
  }

  const taskCount  = project.task_count  || 0
  const totalHours = project.total_hours || 0

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      className="card cursor-pointer transition-all duration-200 p-5 group"
      style={{ '--hover-border': 'var(--teal-dim)' }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--teal-dim)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          {project.project_number && (
            <span className="inline-block text-xs font-mono font-medium px-2 py-0.5 rounded mb-2"
                  style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--teal-bright)', border: '1px solid rgba(20,184,166,0.2)' }}>
              {project.project_number}
            </span>
          )}
          <h3 className="font-semibold text-base truncate" style={{ color: 'var(--text-primary)' }}>
            {project.name}
          </h3>
          {project.description && (
            <p className="text-sm mt-0.5 line-clamp-1" style={{ color: 'var(--text-muted)' }}>
              {project.description}
            </p>
          )}
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="ml-3 opacity-0 group-hover:opacity-100 transition-opacity text-lg leading-none hover:text-red-400"
          style={{ color: 'var(--text-muted)' }}
          title="Delete"
        >×</button>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-5 pt-3"
           style={{ borderTop: '1px solid var(--border)' }}>
        <div>
          <span className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{taskCount}</span>
          <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>tasks</span>
        </div>
        <div>
          <span className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            {totalHours > 0 ? totalHours.toFixed(1) : '0'}
          </span>
          <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>hrs</span>
        </div>
        <div className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>
          {new Date(project.created_at).toLocaleDateString()}
        </div>
      </div>
    </div>
  )
}

function NewProjectModal({ onClose, onCreate }) {
  const [form, setForm]     = useState({ name: '', project_number: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('Project name is required'); return }
    setSaving(true)
    try {
      const res = await projectsApi.create(form)
      onCreate(res.data)
    } catch {
      setError('Failed to create project')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50"
         style={{ background: 'rgba(0,0,0,0.7)' }}
         onClick={onClose}>
      <div className="card w-full max-w-md p-6" onClick={e => e.stopPropagation()}>

        <h2 className="text-lg font-semibold mb-5" style={{ color: 'var(--text-primary)' }}>
          New Project
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Project Name *', key: 'name',           placeholder: 'e.g. Office Building Electrical' },
            { label: 'Project Number', key: 'project_number', placeholder: 'e.g. 25-0123' },
          ].map(({ label, key, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-subtle)' }}>
                {label}
              </label>
              <input
                className="w-full px-3 py-2 text-sm"
                value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
                autoFocus={key === 'name'}
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-subtle)' }}>
              Description
            </label>
            <textarea
              className="w-full px-3 py-2 text-sm resize-none"
              rows={2}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Optional notes"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3 justify-end pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm transition-colors"
              style={{ color: 'var(--text-muted)' }}>
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="btn-teal px-5 py-2 text-sm">
              {saving ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    projectsApi.list().then(res => {
      setProjects(res.data)
      setLoading(false)
    })
  }, [])

  return (
    <Layout>
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Projects
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Manage project task plans
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-teal px-4 py-2 text-sm flex items-center gap-2">
          <span className="text-base leading-none">+</span> New Project
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-24" style={{ color: 'var(--text-muted)' }}>
          Loading…
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-24">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="text-lg font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            No projects yet
          </h3>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Create your first project to get started
          </p>
          <button onClick={() => setShowModal(true)} className="btn-teal px-5 py-2.5 text-sm">
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(p => (
            <ProjectCard
              key={p.id}
              project={p}
              onDelete={id => setProjects(ps => ps.filter(x => x.id !== id))}
            />
          ))}
        </div>
      )}

      {showModal && (
        <NewProjectModal
          onClose={() => setShowModal(false)}
          onCreate={project => { setProjects(ps => [project, ...ps]); setShowModal(false) }}
        />
      )}
    </Layout>
  )
}
