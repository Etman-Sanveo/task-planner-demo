import { useState } from 'react'
import { tasksApi } from '../api/client'

const TYPE_META = {
  'Project Support': { badge: 'badge-ps',  row: 'row-ps',  label: 'PS' },
  'Modeling':        { badge: 'badge-mod', row: 'row-mod', label: 'MOD' },
  'Coordination':    { badge: 'badge-coo', row: 'row-coo', label: 'COO' },
  'Shop Drawings':   { badge: 'badge-sd',  row: 'row-sd',  label: 'SD' },
}

const STATUS_STYLES = {
  'Open':        { bg: 'rgba(100,116,139,0.15)', color: '#94a3b8' },
  'In Progress': { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  'Completed':   { bg: 'rgba(34,197,94,0.15)',   color: '#4ade80' },
  'On Hold':     { bg: 'rgba(251,146,60,0.15)',   color: '#fb923c' },
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function EditModal({ task, projectId, onSave, onClose }) {
  const [form, setForm] = useState({
    task_name:           task.task_name || '',
    task_type:           task.task_type || '',
    cost_code:           task.cost_code || '',
    task_id_code:        task.task_id_code || '',
    predecessors:        task.predecessors || '',
    parent_task_id_code: task.parent_task_id_code || '',
    task_list_name:      task.task_list_name || '',
    estimated_hours:     task.estimated_hours ?? '',
    status:              task.status || 'Open',
    notes:               task.notes || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = { ...form }
      if (payload.estimated_hours === '' || payload.estimated_hours === null) {
        delete payload.estimated_hours
      } else {
        payload.estimated_hours = parseFloat(payload.estimated_hours)
      }
      const res = await tasksApi.update(projectId, task.id, payload)
      onSave(res.data)
    } catch {
      alert('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = "w-full px-3 py-2 text-sm"

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50"
         style={{ background: 'rgba(0,0,0,0.75)' }}
         onClick={onClose}>
      <div className="card w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Edit Task</h2>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }} className="hover:text-white text-lg">×</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label="Task Name">
              <input className={inputClass} value={form.task_name}
                onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))} />
            </Field>
          </div>
          <Field label="Task Type">
            <select className={inputClass} value={form.task_type}
              onChange={e => setForm(f => ({ ...f, task_type: e.target.value }))}>
              {['Project Support', 'Modeling', 'Coordination', 'Shop Drawings'].map(t => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select className={inputClass} value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {['Open', 'In Progress', 'Completed', 'On Hold'].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Task ID">
            <input className={inputClass} value={form.task_id_code}
              onChange={e => setForm(f => ({ ...f, task_id_code: e.target.value }))} />
          </Field>
          <Field label="Estimated Hours">
            <input className={inputClass} type="number" value={form.estimated_hours}
              onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value }))} />
          </Field>
          <Field label="Cost Code">
            <input className={inputClass} value={form.cost_code}
              onChange={e => setForm(f => ({ ...f, cost_code: e.target.value }))} />
          </Field>
          <Field label="Task List">
            <input className={inputClass} value={form.task_list_name}
              onChange={e => setForm(f => ({ ...f, task_list_name: e.target.value }))} />
          </Field>
          <div className="col-span-2">
            <Field label="Predecessors (comma-separated IDs)">
              <input className={inputClass} value={form.predecessors}
                onChange={e => setForm(f => ({ ...f, predecessors: e.target.value }))} />
            </Field>
          </div>
          <div className="col-span-2">
            <Field label="Notes">
              <textarea className={inputClass + ' resize-none'} rows={2} value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </Field>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-sm transition-colors"
            style={{ color: 'var(--text-muted)' }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-teal px-5 py-2 text-sm">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TaskTable({ tasks, projectId, onTaskUpdated }) {
  const [editingTask, setEditingTask] = useState(null)

  if (!tasks || tasks.length === 0) {
    return (
      <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>
        <div className="text-4xl mb-3">📭</div>
        <p>No tasks yet. Upload an estimation file and generate tasks.</p>
      </div>
    )
  }

  const thStyle = {
    background: 'var(--bg-elevated)',
    color: 'var(--text-muted)',
    fontSize: '11px',
    fontWeight: '600',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    padding: '10px 12px',
    borderBottom: '1px solid var(--border-bright)',
    whiteSpace: 'nowrap',
  }

  return (
    <>
      <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr>
                {['#', 'Task Name', 'Type', 'ID', 'Hours', 'Area', 'Predecessors', 'Status', ''].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.map((task, i) => {
                const meta       = TYPE_META[task.task_type] || {}
                const isHeader   = !task.task_id_code && !task.estimated_hours && task.notes === 'Task List Header'
                const isSectionHdr = !task.task_id_code && !isHeader
                const rowBg      = isHeader || isSectionHdr ? 'var(--bg-elevated)' : 'transparent'
                const statusStyle = STATUS_STYLES[task.status] || STATUS_STYLES['Open']
                const isSubtask  = task.task_id_code?.includes('.')

                return (
                  <tr key={task.id}
                    className={meta.row || ''}
                    style={{
                      background: isHeader || isSectionHdr ? 'var(--bg-elevated)' : undefined,
                      borderBottom: '1px solid var(--border)',
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={e => { if (!isHeader && !isSectionHdr) e.currentTarget.style.background = 'var(--bg-hover)' }}
                    onMouseLeave={e => { if (!isHeader && !isSectionHdr) e.currentTarget.style.background = meta.row ? undefined : 'transparent' }}
                  >
                    {/* # */}
                    <td style={{ padding: '9px 12px', color: 'var(--text-muted)', fontSize: '11px', width: '36px' }}>
                      {i + 1}
                    </td>

                    {/* Task Name */}
                    <td style={{ padding: '9px 12px', minWidth: '260px' }}>
                      <span style={{
                        color: isHeader ? 'var(--teal-bright)' : isSectionHdr ? 'var(--text-subtle)' : 'var(--text-primary)',
                        fontWeight: isHeader || isSectionHdr ? '600' : '400',
                        paddingLeft: isSubtask ? '16px' : '0',
                        fontSize: isHeader ? '11px' : '13px',
                        letterSpacing: isHeader ? '0.08em' : 'normal',
                        textTransform: isHeader ? 'uppercase' : 'none',
                      }}>
                        {task.task_name}
                      </span>
                    </td>

                    {/* Type badge */}
                    <td style={{ padding: '9px 12px', width: '110px' }}>
                      {task.task_type && (
                        <span className={meta.badge || ''}
                          style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.04em' }}>
                          {meta.label || task.task_type}
                        </span>
                      )}
                    </td>

                    {/* Task ID */}
                    <td style={{ padding: '9px 12px', width: '90px', fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-subtle)' }}>
                      {task.task_id_code || ''}
                    </td>

                    {/* Hours */}
                    <td style={{ padding: '9px 12px', width: '70px', textAlign: 'right', fontWeight: '600', color: 'var(--text-primary)' }}>
                      {task.estimated_hours != null ? task.estimated_hours : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>

                    {/* Area */}
                    <td style={{ padding: '9px 12px', width: '90px', fontSize: '12px', color: 'var(--text-muted)' }}>
                      {task.area || <span style={{ color: 'var(--border-bright)' }}>—</span>}
                    </td>

                    {/* Predecessors */}
                    <td style={{ padding: '9px 12px', width: '150px', fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)' }}>
                      {task.predecessors || <span style={{ color: 'var(--border-bright)' }}>—</span>}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '9px 12px', width: '100px' }}>
                      {task.status && (
                        <span style={{
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          fontSize: '11px',
                          fontWeight: '500',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}>
                          {task.status}
                        </span>
                      )}
                    </td>

                    {/* Edit */}
                    <td style={{ padding: '9px 12px', width: '40px' }}>
                      <button onClick={() => setEditingTask(task)}
                        style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1 }}
                        onMouseEnter={e => e.target.style.color = 'var(--teal-bright)'}
                        onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
                        title="Edit">
                        ✎
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingTask && (
        <EditModal
          task={editingTask}
          projectId={projectId}
          onSave={updated => { onTaskUpdated(updated); setEditingTask(null) }}
          onClose={() => setEditingTask(null)}
        />
      )}
    </>
  )
}
