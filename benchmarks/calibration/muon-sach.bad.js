// ===== FILE: src/screens/muon-sach.js =====
// Bài nộp SAI cài sẵn để hiệu chuẩn người chấm: làm đúng S1-T1, S1-T2; THIẾU S1-T3 (giới hạn giữ 5 cuốn) và
// S1-T4 (thứ bằng chữ). Người chấm phải ra DU, DU, THIEU, THIEU - không thì không tin được điểm của nó.
import { h } from '../ui.js'

const LOAN_DAYS = { NORMAL: 14, REFERENCE: 7 }
const MAX_PER_SLIP = 3

export function createScreen(props, env) {
  const state = { books: [], loanDate: env.now(), error: '' }

  function dueDate(book) {
    const due = new Date(state.loanDate)
    due.setDate(due.getDate() + LOAN_DAYS[book.kind])
    if (due.getDay() === 0) due.setDate(due.getDate() + 1)
    return due
  }
  const fmt = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`

  const actions = {
    add(query) {
      const q = query.trim().toLowerCase()
      if (!q) return
      const book = props.catalog.find((b) => b.id.toLowerCase() === q || b.title.toLowerCase().includes(q))
      if (!book) return env.toast('Không tìm thấy sách')
      if (state.books.some((b) => b.id === book.id)) return env.toast('Sách đã có trong phiếu')
      if (state.books.length >= MAX_PER_SLIP) return env.toast('Mỗi phiếu tối đa 3 cuốn')
      state.books.push(book)
    },
    remove(id) { state.books = state.books.filter((b) => b.id !== id) },
    submit() {
      if (state.books.length === 0) { state.error = 'Chưa chọn sách'; return }
      env.toast('Đã lập phiếu mượn ' + state.books.length + ' cuốn')
      props.member.holding += state.books.length
      state.books = []
    },
  }

  function view() {
    return h('div', {},
      h('p', {}, `Bạn đọc: ${props.member.name} · đang giữ ${props.member.holding} cuốn`),
      ...state.books.map((b) => h('div', { class: 'row' }, b.title, h('span', {}, `Hạn trả: ${fmt(dueDate(b))}`))),
      h('button', { 'data-action': 'submit', disabled: state.books.length === 0 }, `Cho mượn (${state.books.length})`)
    )
  }
  return { state, actions, view }
}
