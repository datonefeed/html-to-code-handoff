import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

import { hintFor, HINT, LINK_RE } from '../hooks/design-link-hint.mjs'
import { isArtifactLink } from '../scripts/design-source.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const HOOK = join(ROOT, 'hooks', 'design-link-hint.mjs')
// Link dựng lúc chạy - repo không chứa link artifact nào có id.
const view = () => `https://claude.ai/artifact/${randomUUID().replaceAll('-', '').slice(0, 22)}`
const handoff = () => `https://claude.ai/code/artifact/${randomUUID()}`
const ask = (prompt) => JSON.stringify({ prompt, hook_event_name: 'UserPromptSubmit' })

test('link thiết kế ở cả 2 dạng, đi một mình / kèm câu bàn giao / kèm câu tự viết → chèn chỉ dẫn', () => {
  const cases = [
    view(),
    handoff(),
    `Implement this design in this codebase: ${handoff()}\nRead the design's files from that link. Match how it looks, using this codebase's own components and conventions.`,
    `Dựng giúp tôi màn này theo thiết kế ${view()} nhé, dùng component sẵn có.`,
  ]
  for (const p of cases) assert.equal(hintFor(ask(p), {}), HINT, p)
})

test('không có link artifact → im (kể cả link claude.ai khác, link artifact của host khác)', () => {
  for (const p of [
    'Sửa chữ trên nút Lưu thành Ghi.',
    `xem https://claude.ai/chat/${randomUUID()}`,
    `https://example.com/artifact/${randomUUID()}`,
    'claude.ai/artifact/ (chỉ là chữ, không có id)',
  ]) {
    assert.equal(hintFor(ask(p), {}), '', p)
  }
})

test('tắt bằng HTML_TO_CODE_HANDOFF_LINK_HINT=0; đầu vào hỏng → im', () => {
  assert.equal(hintFor(ask(handoff()), { HTML_TO_CODE_HANDOFF_LINK_HINT: '0' }), '')
  assert.equal(hintFor('không phải JSON', {}), '')
  assert.equal(hintFor(JSON.stringify({ prompt: 5 }), {}), '')
})

test('chỉ dẫn dặn KIỂM là thiết kế trước, và im lặng khi là tài liệu / slide', () => {
  assert.match(HINT, /canvas\.json/)
  assert.match(HINT, /\*\.dc\.html/)
  assert.match(HINT, /KHÔNG nhắc gì/)
  assert.match(HINT, /\/html-to-code-handoff:scan <link>/)
  assert.ok(HINT.length < 10000, 'giới hạn 10 000 ký tự của stdout hook')
})

test('mẫu link của hook nhận ĐÚNG những link mà isArtifactLink của script nhận', () => {
  const samples = [view(), handoff(), `http://claude.ai/artifact/${randomUUID()}`, `https://claude.ai/chat/${randomUUID()}`, 'design/a.html']
  for (const s of samples) assert.equal(LINK_RE.test(s), isArtifactLink(s), s)
})

test('chạy thật: có link → stdout là chỉ dẫn, thoát 0; không link / đầu vào hỏng / bị tắt → stdout rỗng, thoát 0', () => {
  const run = (input, env = {}) =>
    spawnSync(process.execPath, [HOOK], { input, encoding: 'utf8', env: { ...process.env, ...env } })
  const yes = run(ask(handoff()))
  assert.equal(yes.status, 0)
  assert.match(yes.stdout, /^\[html-to-code-handoff\]/)
  for (const [input, env] of [[ask('không có link'), {}], ['{hỏng', {}], ['', {}], [ask(view()), { HTML_TO_CODE_HANDOFF_LINK_HINT: '0' }]]) {
    const r = run(input, env)
    assert.equal(r.status, 0)
    assert.equal(r.stdout, '')
    assert.equal(r.stderr, '')
  }
})
