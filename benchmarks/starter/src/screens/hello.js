// Màn mẫu - cho thấy quy ước của kho mã (xem src/ui.js). Không liên quan tới màn bạn sẽ dựng.
import { h } from '../ui.js'

export function createScreen(props, env) {
  const state = { name: props.name ?? '', greeted: false }

  const actions = {
    setName(value) {
      state.name = value.trim()
    },
    greet() {
      if (!state.name) {
        env.toast('Nhập tên trước đã')
        return
      }
      state.greeted = true
    },
  }

  function view() {
    return h('section', { class: 'hello' },
      h('input', { name: 'name', value: state.name }),
      h('button', { 'data-action': 'greet', disabled: !state.name }, 'Chào'),
      state.greeted ? h('p', {}, `Xin chào, ${state.name}!`) : null
    )
  }

  return { state, actions, view }
}
