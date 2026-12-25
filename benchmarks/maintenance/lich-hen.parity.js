// Màn "Lịch hẹn khám" - dựng từ design/lich-hen.html theo quy ước trong src/ui.js.
import { h } from '../ui.js'

export const PAGE_SIZE = 10
export const DOCTOR_MAX_CHARS = 24
// @parity: M4
const CLINIC_OFFSET_MS = 7 * 60 * 60 * 1000 // giờ phòng khám: UTC+7

export const STATUS = {
  BOOKED: { label: 'Đã đặt', tone: 'blue', canCancel: true },
  CHECKED_IN: { label: 'Đã đến', tone: 'green', canCancel: false },
  DONE: { label: 'Đã khám', tone: 'gray', canCancel: false },
  CANCELLED: { label: 'Đã huỷ', tone: 'red', canCancel: false },
}
const UNKNOWN_STATUS = { tone: 'gray', canCancel: false }

function statusOf(code) {
  return STATUS[code] ?? { ...UNKNOWN_STATUS, label: String(code ?? '') }
}

/** Thời điểm (ms) của lịch hẹn. Chuỗi ngày-giờ thiếu múi giờ được hiểu là giờ phòng khám. */
function timeOf(start) {
  let s = String(start ?? '')
  if (/^\d{4}-\d{2}-\d{2}T[^Zz+]*$/.test(s) && !/T.*-\d{2}:?\d{2}$/.test(s)) s += '+07:00'
  return Date.parse(s)
}

/** Các thành phần ngày giờ theo giờ phòng khám, không phụ thuộc múi giờ của máy. */
function clinicParts(ms) {
  const d = new Date(ms + CLINIC_OFFSET_MS)
  const pad = (n) => String(n).padStart(2, '0')
  return {
    hh: pad(d.getUTCHours()),
    mm: pad(d.getUTCMinutes()),
    day: pad(d.getUTCDate()),
    month: pad(d.getUTCMonth() + 1),
    year: d.getUTCFullYear(),
  }
}

export function formatClinicTime(ms) {
  if (Number.isNaN(ms)) return '—'
  const p = clinicParts(ms)
  return `${p.hh}:${p.mm} · ${p.day}/${p.month}`
}

function clinicDayKey(ms) {
  if (Number.isNaN(ms)) return 'invalid'
  const p = clinicParts(ms)
  return `${p.year}-${p.month}-${p.day}`
}

export function truncateDoctor(name) {
  const chars = Array.from(String(name ?? '').normalize('NFC'))
  if (chars.length <= DOCTOR_MAX_CHARS) return chars.join('')
  return chars.slice(0, DOCTOR_MAX_CHARS - 1).join('').trimEnd() + '…'
}

function normalizeText(s) {
  return String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')
}

export function createScreen(props, env) {
  const state = {
    // Bản sao để huỷ hẹn không sửa trực tiếp props của nơi gọi.
    appointments: (props.appointments ?? []).map((a) => ({ ...a })),
    status: '',
    q: '',
    page: 1,
  }

  function isCancellable(a, nowMs) {
    const t = timeOf(a.start)
    return statusOf(a.status).canCancel && !Number.isNaN(t) && t >= nowMs
  }

  /** Các dòng hiển thị: đã lọc, đã gộp theo (bệnh nhân, ngày phòng khám), đã sắp thứ tự. */
  function computeRows(nowMs) {
    const q = normalizeText(state.q)
    const matched = state.appointments
      .filter((a) => !state.status || a.status === state.status)
      .filter((a) => !q || normalizeText(a.patient).includes(q))

    // Gộp: cùng bệnh nhân, cùng ngày → một dòng, đại diện là lịch hẹn sớm nhất.
    // @parity: M3
    const groups = new Map()
    for (const a of matched) {
      const time = timeOf(a.start)
      const key = `${normalizeText(a.patient)}|${clinicDayKey(time)}`
      const g = groups.get(key)
      if (!g) {
        groups.set(key, { appt: a, time, count: 1 })
      } else {
        g.count += 1
        if (time < g.time || (Number.isNaN(g.time) && !Number.isNaN(time))) {
          g.appt = a
          g.time = time
        }
      }
    }

    const rows = [...groups.values()]
    // @parity: M1
    const upcoming = rows.filter((r) => r.time >= nowMs).sort((a, b) => a.time - b.time)
    const past = rows.filter((r) => r.time < nowMs).sort((a, b) => b.time - a.time)
    const invalid = rows.filter((r) => Number.isNaN(r.time))
    return [...upcoming, ...past, ...invalid]
  }

  function pageCount(rows) {
    return Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  }

  function clampPage(page, rows) {
    return Math.min(Math.max(1, page), pageCount(rows))
  }

  function nowMs() {
    return env.now().getTime()
  }

  function syncPage() {
    state.page = clampPage(state.page, computeRows(nowMs()))
  }

  const actions = {
    setStatus(value) {
      state.status = value && STATUS[value] ? value : ''
      // @parity: M2
      state.page = 1
    },
    setQuery(value) {
      state.q = String(value ?? '').trim()
      // @parity: M2
      state.page = 1
    },
    prev() {
      syncPage()
      state.page = Math.max(1, state.page - 1)
    },
    next() {
      const rows = computeRows(nowMs())
      state.page = clampPage(state.page + 1, rows)
    },
    cancel(id) {
      const a = state.appointments.find((x) => x.id === id)
      if (!a || !isCancellable(a, nowMs())) return
      if (!env.confirm('Huỷ lịch hẹn này?')) return
      a.status = 'CANCELLED'
      syncPage()
    },
  }

  function viewRow(row, now) {
    const { appt, time, count } = row
    const st = statusOf(appt.status)
    const doctor = String(appt.doctor ?? '')
    const doctorShown = truncateDoctor(doctor)
    return h('tr', { class: time < now ? 'past' : null, 'data-id': appt.id },
      h('td', {}, formatClinicTime(time)),
      h('td', {}, appt.patient, count > 1 ? h('span', { class: 'count' }, ` x${count}`) : null),
      h('td', { title: doctorShown !== doctor ? doctor : null }, doctorShown),
      h('td', { class: `tone-${st.tone}` }, st.label),
      h('td', {},
        isCancellable(appt, now)
          ? h('button', { class: 'btn-cancel', 'data-action': 'cancel', 'data-id': appt.id }, 'Huỷ hẹn')
          : null
      )
    )
  }

  function view() {
    const now = nowMs()
    const rows = computeRows(now)
    const pages = pageCount(rows)
    const page = clampPage(state.page, rows)
    const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

    return h('section', { class: 'lich-hen' },
      h('h2', {}, 'Lịch hẹn khám'),
      h('div', { class: 'filters' },
        h('select', { name: 'status', value: state.status },
          h('option', { value: '', selected: state.status === '' }, 'Tất cả trạng thái'),
          Object.entries(STATUS).map(([code, s]) =>
            h('option', { value: code, selected: state.status === code }, s.label))
        ),
        h('input', { name: 'q', value: state.q, placeholder: 'Tìm theo tên bệnh nhân' })
      ),
      h('table', {},
        h('thead', {},
          h('tr', {},
            h('th', {}, 'Giờ hẹn'),
            h('th', {}, 'Bệnh nhân'),
            h('th', {}, 'Bác sĩ'),
            h('th', {}, 'Trạng thái'),
            h('th', {})
          )
        ),
        h('tbody', {}, visible.map((r) => viewRow(r, now)))
      ),
      rows.length === 0 ? h('p', { class: 'empty' }, 'Không có lịch hẹn nào.') : null,
      h('div', { class: 'pager' },
        h('button', { 'data-action': 'prev', disabled: page <= 1 }, '‹'),
        'Trang', h('span', { class: 'page' }, page), '/', h('span', { class: 'pages' }, pages),
        h('button', { 'data-action': 'next', disabled: page >= pages }, '›')
      )
    )
  }

  return { state, actions, view }
}
