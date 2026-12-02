#!/usr/bin/env node
/**
 * check-parity.mjs - kiểm một bảng đối chiếu đã điền, trước khi coi màn là xong.
 *
 * VÌ SAO LÀ SCRIPT: bảng đối chiếu chỉ có tác dụng khi KHÔNG CÒN Ô TRỐNG. Mà ô trống là thứ mắt
 * người lướt qua dễ nhất, nhất là bảng 60 dòng. Ba lỗi hay gặp, script bắt được cả ba:
 *   1. còn dòng TODO mà vẫn báo xong;
 *   2. dòng đánh DIFF (lệch có chủ ý) nhưng không có mặt ở Danh sách lệch - tức là cắt bớt rồi im;
 *   3. dòng đánh DONE mà cột "hành vi đúng phải là gì" để trống - không ghi hành vi thì không có
 *      gì để đối chiếu, chữ DONE đó không chứng minh điều gì.
 *
 * CHẠY:
 *   node scripts/check-parity.mjs parity-screen.md
 *   node scripts/check-parity.mjs parity-screen.md --allow-todo     # đang làm dở, chỉ muốn xem số
 *   node scripts/check-parity.mjs parity-*.md                       # nhiều file một lượt
 *
 * MÃ THOÁT: 0 khi bảng dùng được · 1 khi còn chỗ hở · 2 khi không đọc được file.
 */

import { readFileSync } from 'node:fs'

/*
 * `--exit-zero` phải được tôn trọng KỂ CẢ ở nhánh lỗi đối số.
 *
 * Trợ giúp và CHANGELOG đều viết "LUÔN thoát 0". Nhưng lỗi đối số xảy ra lúc đang phân tích đối
 * số, tức là TRƯỚC khi biết có cờ đó hay không - nên bản trước vẫn thoát 2 ở những nhánh ấy, và
 * lời khai thành sai. Một người duyệt độc lập đo được năm nhánh như vậy.
 *
 * Đọc thẳng `process.argv` để lời khai đúng ở mọi nhánh.
 */
const ARGV_EXIT_ZERO = process.argv.includes('--exit-zero')
const failExit = (code) => process.exit(ARGV_EXIT_ZERO ? 0 : code)


/**
 * DONE   xong và đã đối chiếu
 * MISSING code THIẾU hoặc làm khác thiết kế, KHÔNG cố ý -> việc phải sửa
 * DIFF   lệch CÓ CHỦ Ý -> việc cần người quyết, phải có mặt ở Danh sách lệch
 * BLOCKED chờ phía khác -> cũng phải có mặt ở Danh sách lệch
 * TODO   chưa làm
 */
const STATUSES = ['DONE', 'MISSING', 'DIFF', 'BLOCKED', 'TODO']
const NEEDS_DEVIATION_ENTRY = ['DIFF', 'BLOCKED']

/** Số ký tự "có nghĩa" - gạch ngang, dấu chấm, khoảng trắng không chứng minh điều gì. */
const meaningful = (s) => String(s ?? '').replace(/[-–—.·•\s✓×x]/gi, '').length

function parseArgs(argv) {
  const files = []
  let allowTodo = false
  let quiet = false
  let exitZero = false
  for (const a of argv) {
    if (a === '--allow-todo') allowTodo = true
    else if (a === '--quiet') quiet = true
    else if (a === '--exit-zero') exitZero = true
    else if (a === '--help' || a === '-h') return { help: true, files, allowTodo, quiet, exitZero }
    else if (a.startsWith('--')) {
      // Cờ gõ sai KHÔNG được bỏ qua im lặng: hai công cụ anh em đã từ chối cờ lạ,
      // và hai script cùng gói mà hai chuẩn xử lý đối số chính là "hai bản lệch nhau".
      console.log(`Không biết cờ ${a}. Xem: node scripts/check-parity.mjs --help`)
      failExit(2)
    }
    else if (!a.startsWith('--')) files.push(a)
  }
  return { files, allowTodo, quiet, exitZero }
}

const HELP = `check-parity.mjs - kiểm bảng đối chiếu đã điền

  node scripts/check-parity.mjs <parity.md> [...] [--allow-todo] [--quiet]

  --allow-todo   không coi dòng TODO là lỗi (dùng khi đang làm dở)
  --quiet        chỉ in khi có lỗi
  --exit-zero    luôn thoát 0 (kết quả vẫn in đủ). Dùng khi kết quả được chèn vào
                 một skill: mã thoát khác 0 có thể làm hỏng lượt gọi.
                 KHÔNG dùng trong CI - ở CI bạn CẦN nó đỏ.`

/** Tách các dòng bảng dạng | M1 | ... | TRANGTHAI | */
export function parseParity(text) {
  const rows = []
  const issues = []
  const lines = text.split(/\r?\n/)

  let inDiffSection = false
  /* Chỉ đọc bảng mà HÀNG TIÊU ĐỀ có cột "Trạng thái". Tài liệu khuyên ghi thêm một bảng "dòng đã
     xoá khỏi bảng và vì sao"; không phân biệt thì script đọc cột cuối của bảng đó thành trạng thái
     và báo lỗi oan - làm đúng tài liệu lại bị script chặn là cách nhanh nhất để người ta bỏ script. */
  let inParityTable = false
  const diffMentions = new Set()
  const checklist = { total: 0, ticked: 0 }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]

    if (/^#{1,6}\s/.test(line)) {
      inDiffSection = /danh\s*s[áa]ch\s*l[eệ]ch/i.test(line)
      inParityTable = false
      continue
    }
    if (line.trim() === '') {
      inParityTable = false
      continue
    }

    const check = line.match(/^\s*[-*]\s*\[( |x|X)\]/)
    if (check) {
      checklist.total += 1
      if (check[1].toLowerCase() === 'x') checklist.ticked += 1
      continue
    }

    if (!line.trim().startsWith('|')) continue
    const cells = line.split('|').slice(1, -1).map((c) => c.trim())
    if (cells.length < 2) continue
    if (/^-{2,}$/.test(cells[0].replace(/[: ]/g, '-'))) continue // dòng kẻ

    if (/tr[aạ]ng\s*th[aá]i/i.test(cells[cells.length - 1])) {
      inParityTable = true
      continue // hàng tiêu đề
    }

    const id = cells[0]
    if (!/^[A-Za-z]+\d+$/.test(id)) continue
    if (!inParityTable && !inDiffSection) continue

    if (inDiffSection) {
      diffMentions.add(id)
      continue
    }

    const status = (cells[cells.length - 1] || '').toUpperCase()
    const behaviour = cells.length >= 3 ? cells[cells.length - 2] : ''
    rows.push({ id, status, behaviour, line: i + 1, cells })
  }

  for (const r of rows) {
    if (!STATUSES.includes(r.status)) {
      issues.push({
        level: 'error',
        id: r.id,
        line: r.line,
        message: `trạng thái "${r.status || '(trống)'}" không hợp lệ - phải là ${STATUSES.join(' / ')}`,
      })
      continue
    }
    if (NEEDS_DEVIATION_ENTRY.includes(r.status) && !diffMentions.has(r.id)) {
      issues.push({
        level: 'error',
        id: r.id,
        line: r.line,
        message: `đánh ${r.status} nhưng không có mặt ở Danh sách lệch - cắt bớt mà không ai biết`,
      })
    }
    /* Không chỉ kiểm ô RỖNG: một dấu gạch chứng minh đúng bằng chữ DONE, mà ô "-" thì vượt qua mọi
       phép kiểm rỗng. Đòi tối thiểu vài ký tự có nghĩa. */
    if (r.status === 'DONE' && meaningful(r.behaviour) < 4) {
      issues.push({
        level: 'error',
        id: r.id,
        line: r.line,
        message:
          r.behaviour === ''
            ? 'đánh DONE nhưng không ghi hành vi đúng phải là gì - không có gì để đối chiếu'
            : `đánh DONE mà cột hành vi chỉ có "${r.behaviour}" - viết ra hành vi thật, một dấu gạch không chứng minh gì`,
      })
    }
  }

  const todo = rows.filter((r) => r.status === 'TODO')
  const missing = rows.filter((r) => r.status === 'MISSING')
  const counts = Object.fromEntries(STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]))

  return { rows, issues, todo, missing, counts, checklist, diffMentions: [...diffMentions] }
}

function report(file, result, { allowTodo, quiet }) {
  const hard = result.issues.filter((i) => i.level === 'error')
  const todoBlocks = !allowTodo && result.todo.length > 0
  const checklistOpen = result.checklist.total - result.checklist.ticked
  const ok = hard.length === 0 && !todoBlocks

  if (!ok || !quiet) {
    console.log(`\n${file}`)
    console.log(
      `  ${result.rows.length} dòng: DONE ${result.counts.DONE} · MISSING ${result.counts.MISSING} · ` +
        `DIFF ${result.counts.DIFF} · BLOCKED ${result.counts.BLOCKED} · TODO ${result.counts.TODO}`
    )
    if (result.checklist.total > 0) {
      console.log(`  State đã xem tận mắt: ${result.checklist.ticked}/${result.checklist.total}`)
    }
  }

  for (const i of hard) console.log(`  LỖI  ${i.id} (dòng ${i.line}): ${i.message}`)
  if (todoBlocks) {
    const ids = result.todo.map((t) => t.id).join(', ')
    console.log(`  LỖI  còn ${result.todo.length} dòng TODO: ${ids}`)
  }
  /* Nhắc về state phải in CẢ KHI bảng đạt. Trước đây chỉ in lúc đã đỏ vì lý do khác - tức là im
     đúng lúc cần nhắc nhất, vì bảng đạt là lúc người ta định dừng lại. */
  if (checklistOpen > 0) {
    console.log(
      `  NHẮC còn ${checklistOpen}/${result.checklist.total} state chưa chạy và xem tận mắt - ` +
        'đây là chỗ bắt phần lớn cái thiếu'
    )
  }
  if (result.missing.length > 0) {
    console.log(
      `  NHẮC ${result.missing.length} dòng MISSING là việc PHẢI SỬA (không phải việc chờ người quyết): ` +
        result.missing.map((m) => m.id).join(', ')
    )
  }

  if (ok && !quiet) {
    /* Nói rõ "BẢNG dùng được", không phải "màn dùng được". Một bảng đầy dòng lệch vẫn là bảng hợp
       lệ - nhưng màn thì chưa xong, và hai câu đó rất dễ bị đọc nhầm thành một. */
    const parts = []
    if (result.counts.DIFF + result.counts.BLOCKED > 0) {
      parts.push(`còn ${result.counts.DIFF + result.counts.BLOCKED} dòng chờ người quyết`)
    }
    if (result.missing.length > 0) parts.push(`${result.missing.length} dòng phải sửa`)
    if (checklistOpen > 0) parts.push(`${checklistOpen} state chưa xem`)
    console.log(`  Bảng dùng được${parts.length > 0 ? ' - ' + parts.join(', ') : ''}.`)
  }
  return ok
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const bye = (code) => process.exit(args.exitZero ? 0 : code)
  if (args.help || args.files.length === 0) {
    console.log(HELP)
    if (args.help) process.exit(0)
    return bye(2)
  }
  let allOk = true
  for (const file of args.files) {
    let text
    try {
      text = readFileSync(file, 'utf8')
    } catch (err) {
      console.log(`Không đọc được file: ${file}\n${err.message}`)
      return bye(2)
    }
    const result = parseParity(text)
    if (result.rows.length === 0) {
      console.log(`\n${file}\n  LỖI  không thấy dòng bảng nào dạng | M1 | ... | TRẠNG THÁI |`)
      allOk = false
      continue
    }
    if (!report(file, result, args)) allOk = false
  }
  return bye(allOk ? 0 : 1)
}

if (process.argv[1]?.endsWith('check-parity.mjs')) main()
