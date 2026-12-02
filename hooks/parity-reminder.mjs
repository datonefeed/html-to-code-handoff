#!/usr/bin/env node
/**
 * Hook NHẮC, không chặn.
 *
 * Nhắc gì: trong thư mục làm việc còn bảng đối chiếu có dòng chưa xong (`TODO` hoặc `MISSING`).
 * Đó đúng là loại việc bị quên: bảng nằm im trong một file, không có lệnh nào đỏ vì nó.
 *
 * Ba luật tự áp cho chính mình:
 *
 *   1. KHÔNG BAO GIỜ CHẶN. Luôn thoát 0. Sự kiện `Stop` chặn được bằng mã thoát 2 - file này
 *      không bao giờ trả 2, kể cả khi hỏng.
 *   2. KHÔNG GHI VÀO DỰ ÁN CỦA BẠN, KHÔNG GỌI MẠNG. Thư mục làm việc chỉ được ĐỌC. Nó có ghi
 *      đúng một file nhỏ, và ghi ra ngoài dự án: thư mục dữ liệu của plugin
 *      (`CLAUDE_PLUGIN_DATA`, không có thì về thư mục tạm của hệ điều hành). File đó chỉ chứa
 *      một chữ ký để khỏi nhắc lại y nguyên một câu - không chứa nội dung file nào của bạn.
 *   3. IM KHI KHÔNG ĐƯỢC MỜI. Không có file `parity-*.md` nào thì không in gì. Đó là cách chọn
 *      tham gia: bạn tạo bảng thì hook mới nói.
 *
 * Mọi lỗi đều nuốt. Một hook làm hỏng phiên làm việc của người khác thì tệ hơn hẳn một hook im.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const MAX_FILES = 50
const UNFINISHED = /^(TODO|MISSING)$/i

function quiet() {
  process.exit(0)
}

function speak(message) {
  process.stdout.write(JSON.stringify({ systemMessage: message }))
  process.exit(0)
}

/** Đếm dòng chưa xong trong một bảng markdown có cột "Trạng thái" ở hàng tiêu đề. */
function countUnfinished(text) {
  const lines = text.replaceAll('\r\n', '\n').split('\n')
  let statusCol = -1
  let count = 0
  for (const line of lines) {
    if (!line.trim().startsWith('|')) {
      statusCol = -1
      continue
    }
    const cells = line
      .replaceAll('\\|', '\u0000')
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim().replaceAll('\u0000', '|'))
    if (cells.length === 0) continue
    if (statusCol === -1) {
      const idx = cells.findIndex((c) => /tr[aạ]ng\s*th[aá]i/i.test(c))
      if (idx >= 0) statusCol = idx
      continue
    }
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue
    if (UNFINISHED.test(cells[statusCol] ?? '')) count++
  }
  return count
}

function dataDir() {
  const d = process.env.CLAUDE_PLUGIN_DATA
  if (d) return d
  return join(tmpdir(), 'html-to-code-handoff')
}

try {
  const cwd = process.cwd()
  const files = readdirSync(cwd, { withFileTypes: true })
    .filter((e) => e.isFile() && /^parity-.*\.md$/i.test(e.name))
    .slice(0, MAX_FILES)
    .map((e) => e.name)

  if (files.length === 0) quiet()

  const counts = {}
  for (const name of files) {
    const n = countUnfinished(readFileSync(join(cwd, name), 'utf8'))
    if (n > 0) counts[name] = n
  }
  const names = Object.keys(counts)
  if (names.length === 0) quiet()

  /*
   * Không nhắc lại y nguyên một câu: chỉ nói khi con số đổi.
   *
   * Chữ ký lưu THEO TỪNG THƯ MỤC LÀM VIỆC. Lưu một chữ ký duy nhất cho cả máy thì làm xen kẽ hai
   * dự án sẽ khiến mỗi lần đổi dự án là một lần bị nhắc lại y nguyên - và một lời nhắc bị học
   * cách phớt lờ thì tệ hơn không nhắc.
   */
  const signature = JSON.stringify(counts)
  const store = join(dataDir(), 'parity-reminder.json')
  let seen = {}
  try {
    const parsed = JSON.parse(readFileSync(store, 'utf8'))
    if (parsed && typeof parsed === 'object') seen = parsed.byCwd ?? {}
  } catch {
    seen = {}
  }
  if (seen[cwd] === signature) quiet()
  try {
    mkdirSync(dataDir(), { recursive: true })
    // Giữ tối đa 50 dự án gần nhất, để file không phình ra mãi.
    const entries = Object.entries({ ...seen, [cwd]: signature }).slice(-50)
    writeFileSync(store, JSON.stringify({ byCwd: Object.fromEntries(entries) }), 'utf8')
  } catch {
    /* không ghi được thì thôi, vẫn nói */
  }

  const total = names.reduce((s, n) => s + counts[n], 0)
  const detail = names.map((n) => `${n} (${counts[n]})`).join(', ')
  // Đường dẫn script phải lấy từ BIẾN MÔI TRƯỜNG, không viết ${CLAUDE_PLUGIN_ROOT} vào chuỗi:
  // ở file .mjs đó là nội suy JavaScript, và nó sẽ văng ReferenceError ngay khi hook chạy.
  const script = join(process.env.CLAUDE_PLUGIN_ROOT ?? '.', 'scripts', 'check-parity.mjs')
  speak(
    `[html-to-code-handoff] Còn ${total} dòng chưa xong trong bảng đối chiếu: ${detail}. ` +
      `Dòng TODO = chưa làm, MISSING = code thiếu so với thiết kế. ` +
      `Soát bằng: node "${script}" <file>`
  )
} catch {
  quiet()
}
