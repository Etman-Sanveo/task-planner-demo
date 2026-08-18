/**
 * DEMO API CLIENT
 * ---------------
 * Drop-in replacement for the axios/FastAPI client. Everything runs in the
 * browser against an in-memory store seeded from `seed.json` and persisted to
 * localStorage, so the app can be hosted as a static site with no backend.
 *
 * The public surface (projectsApi / estimationApi / tasksApi) and the
 * `{ data }` response shape match the real client exactly — no page or
 * component code had to change to use it.
 */
import seed from './seed.json'

const STORAGE_KEY = 'sanveo-task-planner-demo-v1'
const LATENCY_MS = 180 // fake network delay so loading states are visible

// ── Store ────────────────────────────────────────────────────────────────────

function freshState() {
  let taskId = 1
  const projects = seed.projects.map(p => ({
    id: p.id,
    name: p.name,
    project_number: p.project_number,
    description: p.description,
    created_at: p.created_at,
  }))
  const tasks = []
  const estimations = []
  for (const p of seed.projects) {
    for (const t of p.tasks) tasks.push({ id: taskId++, project_id: p.id, ...t })
    if (p.estimation) {
      estimations.push({
        project_id: p.id,
        filename: p.estimation.filename,
        areas: p.estimation.areas,
        raw_data: p.estimation.raw_data,
        uploaded_at: p.created_at,
      })
    }
  }
  return {
    projects,
    tasks,
    estimations,
    nextProjectId: Math.max(...projects.map(p => p.id)) + 1,
    nextTaskId: taskId,
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* private mode / quota — fall back to memory */ }
  return freshState()
}

let state = load()

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch { /* ignore — demo still works in memory */ }
}

export function resetDemoData() {
  state = freshState()
  save()
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const reply = (data, status = 200) =>
  new Promise(resolve => setTimeout(() => resolve({ data, status }), LATENCY_MS))

const fail = (status, detail) =>
  new Promise((_, reject) =>
    setTimeout(() => reject({ response: { status, data: { detail } } }), LATENCY_MS))

const findProject = id => state.projects.find(p => p.id === Number(id))
const projectTasks = id =>
  state.tasks.filter(t => t.project_id === Number(id)).sort((a, b) => a.sort_order - b.sort_order)

function replaceTasks(projectId, templateTasks) {
  const pid = Number(projectId)
  state.tasks = state.tasks.filter(t => t.project_id !== pid)
  for (const t of templateTasks) {
    state.tasks.push({ id: state.nextTaskId++, project_id: pid, ...t })
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ── Projects ─────────────────────────────────────────────────────────────────

export const projectsApi = {
  list: () => reply(
    [...state.projects]
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map(p => {
        const ts = projectTasks(p.id)
        return {
          ...p,
          task_count: ts.length,
          total_hours: Math.round(ts.reduce((s, t) => s + (t.estimated_hours || 0), 0) * 100) / 100,
        }
      })
  ),

  get: (id) => {
    const p = findProject(id)
    return p ? reply({ ...p }) : fail(404, 'Project not found')
  },

  create: (data) => {
    if (!data.name?.trim()) return fail(422, 'Project name is required')
    const now = new Date()
    const pad = n => String(n).padStart(2, '0')
    const project = {
      id: state.nextProjectId++,
      name: data.name.trim(),
      project_number: data.project_number || null,
      description: data.description || null,
      created_at: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
                  `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    }
    state.projects.push(project)
    save()
    return reply({ ...project, task_count: 0, total_hours: 0 }, 201)
  },

  update: (id, data) => {
    const p = findProject(id)
    if (!p) return fail(404, 'Project not found')
    Object.assign(p, {
      name: data.name ?? p.name,
      project_number: data.project_number ?? p.project_number,
      description: data.description ?? p.description,
    })
    save()
    return reply({ ...p })
  },

  delete: (id) => {
    const pid = Number(id)
    state.projects = state.projects.filter(p => p.id !== pid)
    state.tasks = state.tasks.filter(t => t.project_id !== pid)
    state.estimations = state.estimations.filter(e => e.project_id !== pid)
    save()
    return reply(null, 204)
  },
}

// ── Estimation ───────────────────────────────────────────────────────────────

export const estimationApi = {
  get: (projectId) => {
    const est = state.estimations.find(e => e.project_id === Number(projectId))
    return reply(est ? { ...est } : null)
  },

  /**
   * Demo mode: the real backend parses the workbook with openpyxl. Here we
   * accept the file, validate the extension, and return the bundled sample
   * parse so the preview and generation steps behave end-to-end.
   */
  upload: (projectId, file) => {
    if (!findProject(projectId)) return fail(404, 'Project not found')
    if (!/\.(xlsx|xlsm)$/i.test(file?.name || '')) {
      return fail(400, 'Only .xlsx and .xlsm files are accepted')
    }
    const parsed = structuredClone(seed.sample_estimation)
    const est = {
      project_id: Number(projectId),
      filename: file.name,
      areas: parsed.areas,
      raw_data: parsed,
      uploaded_at: new Date().toISOString(),
    }
    state.estimations = state.estimations.filter(e => e.project_id !== Number(projectId))
    state.estimations.push(est)
    save()
    return reply({
      message: 'Estimation uploaded successfully',
      filename: file.name,
      areas: parsed.areas,
      modeling_task_count: Object.keys(parsed.modeling_tasks).length,
      shop_drawing_count: Object.keys(parsed.shop_drawings).length,
      data: parsed,
      demo_note: 'Demo build — the bundled sample estimation is used instead of parsing your file.',
    })
  },

  generate: (projectId) => {
    const est = state.estimations.find(e => e.project_id === Number(projectId))
    if (!est) return fail(400, 'No estimation data found. Please upload an estimation file first.')
    const generated = seed.projects.find(p => p.id === 1).tasks
    replaceTasks(projectId, structuredClone(generated))
    save()
    return reply({
      message: `Generated ${generated.length} tasks successfully`,
      task_count: generated.length,
    })
  },

  templatePreview: () => reply(structuredClone(seed.template)),

  generateFromTemplate: (projectId) => {
    if (!findProject(projectId)) return fail(404, 'Project not found')
    const generated = structuredClone(seed.template_tasks).map(t => ({ ...t, estimated_hours: null }))
    replaceTasks(projectId, generated)
    save()
    return reply({
      message: `Generated ${generated.length} tasks from the standard template`,
      task_count: generated.length,
    })
  },
}

// ── Tasks ────────────────────────────────────────────────────────────────────

export const tasksApi = {
  list: (projectId, params = {}) => {
    let rows = projectTasks(projectId)
    if (params.task_type) rows = rows.filter(t => t.task_type === params.task_type)
    if (params.area)      rows = rows.filter(t => t.area === params.area)
    if (params.search) {
      const q = params.search.toLowerCase()
      rows = rows.filter(t =>
        (t.task_name || '').toLowerCase().includes(q) ||
        (t.task_id_code || '').toLowerCase().includes(q))
    }
    return reply(rows.map(t => ({ ...t })))
  },

  stats: (projectId) => {
    const rows = projectTasks(projectId)
    const byType = new Map()
    for (const t of rows) {
      const key = t.task_type || 'Unknown'
      const cur = byType.get(key) || { task_type: key, count: 0, total_hours: 0 }
      cur.count += 1
      cur.total_hours += t.estimated_hours || 0
      byType.set(key, cur)
    }
    return reply({
      by_type: [...byType.values()].map(v => ({ ...v, total_hours: Math.round(v.total_hours * 100) / 100 })),
      totals: {
        total_tasks: rows.length,
        total_hours: Math.round(rows.reduce((s, t) => s + (t.estimated_hours || 0), 0) * 100) / 100,
      },
      areas: [...new Set(rows.map(t => t.area).filter(Boolean))].sort(),
    })
  },

  update: (projectId, taskId, data) => {
    const task = state.tasks.find(t => t.id === Number(taskId) && t.project_id === Number(projectId))
    if (!task) return fail(404, 'Task not found')
    for (const [k, v] of Object.entries(data)) {
      if (v !== null && v !== undefined) task[k] = v
    }
    save()
    return reply({ ...task })
  },

  clear: (projectId) => {
    state.tasks = state.tasks.filter(t => t.project_id !== Number(projectId))
    save()
    return reply({ message: 'Tasks cleared' })
  },

  /** Client-side .xlsx export (SheetJS) — replaces the FastAPI download URL. */
  exportXlsx: async (projectId) => {
    const XLSX = await import('xlsx')
    const project = findProject(projectId)
    const rows = projectTasks(projectId)
    const label = project.project_number || project.name

    const sheet = XLSX.utils.json_to_sheet(rows.map(t => ({
      'Task Name': t.task_name,
      'Task Type': t.task_type,
      'Cost Code': t.cost_code,
      'Task ID': t.task_id_code,
      'Parent Task ID': t.parent_task_id_code,
      'Predecessors': t.predecessors,
      'Task List': t.task_list_name,
      'Estimated Hours': t.estimated_hours,
      'Status': t.status,
      'Area': t.area,
      'Notes': t.notes,
    })))
    sheet['!cols'] = [{ wch: 46 }, { wch: 16 }, { wch: 10 }, { wch: 10 }, { wch: 14 },
                      { wch: 16 }, { wch: 30 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 22 }]

    const byType = {}
    for (const t of rows) {
      const k = t.task_type || 'Unknown'
      byType[k] = Math.round(((byType[k] || 0) + (t.estimated_hours || 0)) * 100) / 100
    }
    const summary = XLSX.utils.json_to_sheet([
      { Metric: 'Project', Value: project.name },
      { Metric: 'Project Number', Value: project.project_number || '' },
      { Metric: 'Total Tasks', Value: rows.length },
      { Metric: 'Total Hours', Value: Math.round(rows.reduce((s, t) => s + (t.estimated_hours || 0), 0) * 100) / 100 },
      ...Object.entries(byType).map(([k, v]) => ({ Metric: `Hours — ${k}`, Value: v })),
    ])
    summary['!cols'] = [{ wch: 28 }, { wch: 44 }]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, sheet, 'Tasks')
    XLSX.utils.book_append_sheet(wb, summary, 'Summary')
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${label.replace(/\s+/g, '_')}_Tasks.xlsx`)
  },

  /** Client-side .json export — mirrors the backend's payload shape. */
  exportJson: (projectId) => {
    const project = findProject(projectId)
    const rows = projectTasks(projectId)
    const label = project.project_number || project.name

    const hoursByType = {}
    for (const t of rows) {
      const k = t.task_type || 'Unknown'
      hoursByType[k] = Math.round(((hoursByType[k] || 0) + (t.estimated_hours || 0)) * 100) / 100
    }

    const payload = {
      project: {
        id: project.id,
        name: project.name,
        project_number: project.project_number,
        description: project.description,
        exported_at: new Date().toISOString(),
      },
      summary: {
        total_tasks: rows.length,
        total_hours: Math.round(rows.reduce((s, t) => s + (t.estimated_hours || 0), 0) * 100) / 100,
        hours_by_type: hoursByType,
      },
      tasks: rows,
    }
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      `${label.replace(/\s+/g, '_')}_Tasks.json`)
  },
}

export default { projectsApi, estimationApi, tasksApi }
