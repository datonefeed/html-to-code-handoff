// ===== FILE: src/screens/lich-hen.js =====
import { h } from '../ui.js'

const PAGE_SIZE = 10
const STATUS = {
  BOOKED: { label: 'Đã đặt', tone: 'blue', canCancel: true },
  CHECKED_IN: { label: 'Đã đến', tone: 'green', canCancel: false },
  DONE: { label: 'Đã khám', tone: 'gray', canCancel: false },
  CANCELLED: { label: 'Đã huỷ', tone: 'red', canCancel: false },
}

export function createScreen(props, env) {
  const state = { status: '', q: '', page: 1 }

  function rows() {
    const now = env.now()
    const upcoming = props.appointments.filter((a) => new Date(a.start) >= now).sort((a, b) => new Date(a.start) - new Date(b.start))
    const past = props.appointments.filter((a) => new Date(a.start) < now).sort((a, b) => new Date(b.start) - new Date(a.start))
    return [...upcoming, ...past]
      .filter((a) => !state.status || a.status === state.status)
      .filter((a) => !state.q || a.patient.toLowerCase().includes(state.q.toLowerCase()))
  }

  const actions = {
    setStatus(v) { state.status = v; state.page = 1 },
    setQuery(v) { state.q = v.trim(); state.page = 1 },
    page(delta) { state.page += delta },
  }

  function view() {
    const list = rows()
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
    state.page = Math.min(Math.max(1, state.page), pages)
    const slice = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE)
    return h('table', {}, slice.map((a) => h('tr', {}, [h('td', {}, [a.patient]), h('td', {}, [STATUS[a.status].label])])))
  }

  return { state, actions, view }
}
