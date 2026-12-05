// Quy ước nhỏ của kho mã này. Một màn = một module trong src/screens/, xuất `createScreen(props, env)`.
//
//   createScreen(props, env) → { state, actions, view }
//     state    : đối tượng trạng thái (đọc được từ ngoài)
//     actions  : các hàm thay đổi state; trả về undefined
//     view()   : trả về cây phần tử dựng bằng h(tag, attrs, ...children)
//
// env cung cấp những thứ màn không tự làm: env.now() (Date hiện tại), env.confirm(text) (true / false),
// env.prompt(text) (chuỗi hoặc null), env.toast(text).

export function h(tag, attrs = {}, ...children) {
  return { tag, attrs: attrs ?? {}, children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) }
}

/** Gom mọi chữ trong cây - dùng khi cần kiểm câu hiển thị. */
export function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (!node) return ''
  return node.children.map(textOf).join(' ')
}
