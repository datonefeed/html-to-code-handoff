#!/usr/bin/env node
/**
 * Hook UserPromptSubmit - lời nhắn có link artifact của claude.ai thì chèn MỘT chỉ dẫn ngắn vào ngữ
 * cảnh của Claude: kiểm link có phải THIẾT KẾ không, phải thì đi qua quy trình đối chiếu hành vi trước
 * khi viết code.
 *
 * Luật của hook này (AGENTS.md):
 * - Không bao giờ chặn: không trả khoá quyết định chặn nào, luôn thoát 0, kể cả khi đầu vào hỏng.
 * - Không ghi gì vào dự án, không gọi mạng. Không mở link - chỉ nhận ra dạng link trong lời nhắn.
 * - Không nói với NGƯỜI DÙNG (không khoá thông báo cho người dùng): hook không biết link là thiết kế hay tài liệu /
 *   slide, mà tài liệu / slide thì không được nhắc gì. Chỉ dẫn đi vào ngữ cảnh của Claude qua stdout
 *   (tài liệu hooks: stdout thường của UserPromptSubmit được thêm vào ngữ cảnh), và chính chỉ dẫn dặn
 *   Claude im lặng khi link không phải thiết kế.
 * - Tắt: đặt biến môi trường HTML_TO_CODE_HANDOFF_LINK_HINT=0 (hook của plugin không tắt riêng được
 *   trong cấu hình - docs/claude-code-features.md F22).
 */
import { readFileSync } from 'node:fs'

/* Cùng mẫu với `isArtifactLink` của scripts/design-source.mjs (bài kiểm canh hai bản giống nhau),
   nhưng tìm ở BẤT KỲ chỗ nào trong lời nhắn, không chỉ đầu chuỗi. Chép, không import: hook phải chạy
   được kể cả khi thư mục scripts/ hỏng. */
export const LINK_RE = /https?:\/\/claude\.ai\/(?:code\/)?artifact\/[A-Za-z0-9_-]+/

export const HINT = [
  '[html-to-code-handoff] Lời nhắn có link artifact của claude.ai.',
  'Trước khi làm gì với link: kiểm nó có phải THIẾT KẾ giao diện không - danh sách file của nó có',
  '`canvas.json` hoặc file `*.dc.html`. Không phải (tài liệu, slide, trang khác) → bỏ qua chỉ dẫn này,',
  'làm theo lời nhắn như bình thường và KHÔNG nhắc gì tới nó.',
  'Là thiết kế → dùng skill `html-to-code-handoff:method` (mục "Lời nhắn có link thiết kế") và, trước',
  'khi viết dòng code nào, đề nghị người dùng chạy `/html-to-code-handoff:scan <link>`: "giống về hình"',
  'chưa phải xong - phải "đủ về hành vi".',
].join('\n')

export function hintFor(input, env = process.env) {
  if (env.HTML_TO_CODE_HANDOFF_LINK_HINT === '0') return ''
  let prompt = ''
  try {
    const data = JSON.parse(input)
    prompt = typeof data?.prompt === 'string' ? data.prompt : ''
  } catch {
    return ''
  }
  return LINK_RE.test(prompt) ? HINT : ''
}

function main() {
  let input = ''
  try {
    input = readFileSync(0, 'utf8')
  } catch {
    input = ''
  }
  let out = ''
  try {
    out = hintFor(input)
  } catch {
    out = ''
  }
  if (out) process.stdout.write(out + '\n')
}

if (process.argv[1]?.endsWith('design-link-hint.mjs')) {
  try {
    main()
  } catch {
    /* không bao giờ thoát khác 0 */
  }
}
