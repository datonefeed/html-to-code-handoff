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

/** Phải TRÙNG `CONTRACT` trong `scripts/check-parity.mjs`. Có bài kiểm canh. Xem docs/interop.md. */
const CONTRACT = 'parity-table v1'

/**
 * BẢN CHÉP Y HỆT của `readContractLine` trong `scripts/check-parity.mjs`.
 *
 * Chép chứ không import: lỗi lúc import thì không `try` nào bắt được, mà hook phải KHÔNG BAO GIỜ
 * chết. Có một bài kiểm chạy CẢ HAI bản trên cùng một bộ ca rồi đòi chúng cho ra cùng giá trị -
 * vì bản trước đây dùng hai cách đọc khác nhau, và `| **Hợp đồng** | parity-table v9 |` làm
 * script DỪNG đúng như thiết kế trong khi hook vẫn đọc bảng đó bằng luật v1.
 */
function readContractLine(text) {
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    let line = raw.trim()
    if (!line.startsWith('|')) continue
    if (!line.endsWith('|')) line += ' |'
    const cells = line.split('|').slice(1, -1).map((c) => c.normalize('NFC').replace(/\p{Cf}/gu, '').trim())
    if (cells.length !== 2) continue
    const label = cells[0].replace(/[*_`]/g, '').trim()
    if (!/^h[oợ]p\s*đ[oồ]ng$/i.test(label)) continue
    return cells[1].replace(/[*_`]/g, '').trim()
  }
  return null
}
const UNFINISHED = /^(TODO|MISSING)$/i

function quiet() {
  process.exit(0)
}

function speak(message) {
  process.stdout.write(JSON.stringify({ systemMessage: message }))
  process.exit(0)
}

/**
 * Bản chép Y HỆT `fenceStep` của scripts/check-parity.mjs (hook không import - lỗi lúc import không
 * `try` nào bắt được). Có bài kiểm đòi hai bản giống nhau, để hook và script đếm như nhau.
 */
function fenceStep(state, line) {
  const m = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
  if (state === null) {
    if (!m || (m[1][0] === '`' && m[2].includes('`'))) return { state: null, skip: false }
    return { state: { ch: m[1][0], len: m[1].length }, skip: true }
  }
  if (m && m[1][0] === state.ch && m[1].length >= state.len && m[2].trim() === '') {
    return { state: null, skip: true }
  }
  return { state, skip: true }
}

/** Bản chép Y HỆT `commentStep` của scripts/check-parity.mjs - cùng lý do, cùng bài kiểm canh. */
function commentStep(open, line) {
  if (!open && !/^ {0,3}<!--/.test(line)) return { open: false, skip: false }
  return { open: !line.includes('-->'), skip: true }
}

/** Bản chép Y HỆT `quoteStep` của scripts/check-parity.mjs - bảng trong trích dẫn `>` vẫn là bảng,
    và khối mở trong trích dẫn đóng khi trích dẫn hết. Cách gọi cũng phải như script (xem dưới). */
function quoteStep(line, limit = Infinity) {
  let text = line
  let depth = 0
  while (depth < limit) {
    /* Sau `>` là một dấu cách HOẶC một tab (CommonMark coi tab như dấu cách). Bản trước chỉ bỏ dấu cách: `>` + tab để
       lại tab, dòng trông như khối code thụt lề, bảng thông tin trong trích dẫn đó không được đọc (lượt tấn công O01). */
    const m = text.match(/^ {0,3}>[ \t]?/)
    if (!m) break
    text = text.slice(m[0].length)
    depth += 1
  }
  return { text, depth }
}

/** Bản chép Y HỆT `blockWalker` của scripts/check-parity.mjs - bộ duyệt dòng dùng chung (gỡ `>`, khối code,
    `<!-- -->`, đúng thứ tự). Cùng lý do, cùng bài kiểm canh. */
function blockWalker() {
  let fence = null
  let comment = false
  let fenceDepth = 0
  let commentDepth = 0
  const walker = {
    fenceOpenedAt: -1,
    commentOpenedAt: -1,
    step(raw, lineNo) {
      /* Khối mở trong trích dẫn đóng khi dòng này có ít tầng `>` hơn (xem quoteStep). */
      const q = quoteStep(raw, fence !== null ? fenceDepth : comment ? commentDepth : Infinity)
      if (fence !== null && q.depth < fenceDepth) {
        fence = null
        walker.fenceOpenedAt = -1
      }
      if (comment && q.depth < commentDepth) {
        comment = false
        walker.commentOpenedAt = -1
      }
      if (fence === null) fenceDepth = q.depth
      if (!comment) commentDepth = q.depth
      /* Khối `<!--` đang mở thì ``` bên trong là chữ thô, không mở khối code (CommonMark: khối HTML giữ mọi dòng tới khi
         đóng). Bản trước vẫn nhận ``` ở đó, và khối code "mở" đó nuốt các dòng TODO / MISSING GitHub vẫn vẽ phía sau
         chú thích - --require-done thoát 0, hook im (lượt tấn công độc lập 2026-12-24). */
      if (!comment) {
        const f = fenceStep(fence, q.text)
        fence = f.state
        if (fence !== null && walker.fenceOpenedAt === -1) walker.fenceOpenedAt = lineNo
        if (fence === null) walker.fenceOpenedAt = -1
        if (f.skip) return { line: q.text, skip: 'fence' }
      }
      const c = commentStep(comment, q.text)
      comment = c.open
      if (comment && walker.commentOpenedAt === -1) walker.commentOpenedAt = lineNo
      if (!comment) walker.commentOpenedAt = -1
      return { line: q.text, skip: c.skip ? 'comment' : null }
    },
  }
  return walker
}

/** Bản chép Y HỆT `splitLines` của scripts/check-parity.mjs - bỏ BOM, nhận CRLF / LF / CR đơn. */
function splitLines(text) {
  return text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
}

/** Bản chép Y HỆT `cleanCell` của scripts/check-parity.mjs - NFC, bỏ ký tự vô hình, đọc `\(` như `(`. */
function cleanCell(text) {
  return text
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .trim()
}

/** Bản chép Y HỆT `splitCells` của scripts/check-parity.mjs - `\|` trong ô, `|` cuối dòng không bắt buộc. */
function splitCells(line) {
  let t = line.trim()
  if (!t.endsWith('|') || t.endsWith('\\|')) t += ' |'
  return t
    .replaceAll('\\|', '\u0000')
    .split('|')
    .slice(1, -1)
    .map((c) => cleanCell(c.replaceAll('\u0000', '|')))
}

/** Đếm dòng chưa xong trong một bảng markdown có cột "Trạng thái" ở hàng tiêu đề. Bỏ qua khối code
    và `<!-- -->`, và nhận dòng bảng thiếu `|` ở đầu - như check-parity. Trả `{ count, unclosed }`:
    `unclosed` khi hết file mà khối code / `<!--` vẫn mở - mọi dòng sau chỗ mở bị bỏ qua, nên con số
    không đáng tin (check-parity báo LỖI ở đây; bản v0.3.0 của hook im). */
function countUnfinished(text) {
  const lines = splitLines(text)
  let statusCol = -1
  let count = 0
  const walk = blockWalker()
  for (let i = 0; i < lines.length; i += 1) {
    const b = walk.step(lines[i], i + 1)
    let line = b.line
    if (b.skip === 'fence') {
      statusCol = -1
      continue
    }
    if (b.skip) continue
    if (!line.trim().startsWith('|') && /^\s*[A-Za-z]+-?\d+\s*\|/.test(line)) line = '| ' + line.trim()
    if (!line.trim().startsWith('|')) {
      statusCol = -1
      continue
    }
    /* splitCells: cùng cách tách ô với check-parity - `|` cuối dòng không bắt buộc, ô đã chuẩn hoá. */
    const cells = splitCells(line)
    if (cells.length === 0) continue
    if (statusCol === -1) {
      const idx = cells.findIndex((c) => /tr[aạ]ng\s*th[aá]i/i.test(c))
      if (idx >= 0) statusCol = idx
      continue
    }
    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue
    if (UNFINISHED.test(cells[statusCol] ?? '')) count++
  }
  return { count, unclosed: walk.fenceOpenedAt !== -1 || walk.commentOpenedAt !== -1 }
}

/**
 * `session_id` từ dữ liệu Claude Code gửi vào stdin (trường chung của mọi hook, theo tài liệu
 * hooks). Không có stdin, stdin là bàn phím, hoặc JSON hỏng thì trả null - hook không bao giờ
 * được chết vì đầu vào.
 */
function sessionIdFromStdin() {
  try {
    if (process.stdin.isTTY) return null
    const raw = readFileSync(0, 'utf8')
    const id = JSON.parse(raw)?.session_id
    return typeof id === 'string' && id.length > 0 ? id : null
  } catch {
    return null
  }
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
  let skippedVersion = 0
  const skipped = []
  const unclosed = []
  for (const name of files) {
    const text = readFileSync(join(cwd, name), 'utf8')

    /*
     * BỎ QUA bảng khai version LẠ.
     *
     * Hook này cũng là một bên ĐỌC `parity-table v1` (xem docs/interop.md), nên nó phải chịu
     * cùng một luật: đọc một định dạng mới bằng luật cũ cho ra con số trông hợp lý mà sai. Bản
     * v0.3.0 đầu tiên không kiểm dòng này - một người duyệt độc lập chỉ ra.
     *
     * Chuỗi hợp đồng để ở đây chứ không import từ `scripts/check-parity.mjs`: hook phải KHÔNG
     * BAO GIỜ chết, mà lỗi lúc import thì không `try` nào bắt được. Có một bài kiểm canh hai
     * chuỗi này luôn bằng nhau.
     */
    const declared = readContractLine(text)
    if (declared !== null && declared !== CONTRACT) {
      skippedVersion += 1
      skipped.push(`${name} ("${declared}")`)
      continue
    }

    const { count: n, unclosed: open } = countUnfinished(text)
    if (n > 0) counts[name] = n
    if (open) unclosed.push(name)
  }
  const names = Object.keys(counts)
  if (names.length === 0 && skippedVersion === 0 && unclosed.length === 0) quiet()

  /*
   * Không nhắc lại y nguyên một câu: chỉ nói khi con số đổi.
   *
   * Chữ ký lưu THEO TỪNG THƯ MỤC LÀM VIỆC. Lưu một chữ ký duy nhất cho cả máy thì làm xen kẽ hai
   * dự án sẽ khiến mỗi lần đổi dự án là một lần bị nhắc lại y nguyên - và một lời nhắc bị học
   * cách phớt lờ thì tệ hơn không nhắc.
   */
  /* `skippedVersion` PHẢI nằm trong chữ ký. Thiếu nó thì số bảng bị bỏ qua đổi từ 1 lên 3 mà
     hook vẫn im - trong khi chú thích ngay dưới đây nói "chỉ nói khi tập vi phạm ĐỔI". */
  const signature = JSON.stringify({ counts, skippedVersion, unclosed })
  const store = join(dataDir(), 'parity-reminder.json')
  let seen = {}
  try {
    const parsed = JSON.parse(readFileSync(store, 'utf8'))
    if (parsed && typeof parsed === 'object') seen = parsed.byCwd ?? {}
  } catch {
    seen = {}
  }
  /*
   * Chống nhắc lặp theo CHỮ KÝ + PHIÊN, không chỉ chữ ký.
   *
   * Bản trước chỉ so chữ ký: nói một lần rồi im cho tới khi con số đổi. Nhưng trong `claude -p` câu
   * nhắc của hook Stop không tới người dùng, mà chữ ký vẫn được ghi là "đã nói" - một người dùng thử
   * độc lập thấy câu nhắc bị tiêu mất: phiên tương tác sau, cùng 5 dòng, hook im. Nay mỗi PHIÊN được
   * nghe một lần; trong cùng một phiên thì vẫn chỉ nói khi con số đổi. Không có `session_id` (chạy
   * tay) thì giữ cách cũ.
   */
  const sessionId = sessionIdFromStdin()
  const prev = seen[cwd]
  const prevSig = typeof prev === 'string' ? prev : prev?.sig
  const prevSession = typeof prev === 'string' ? null : prev?.session ?? null
  if (prevSig === signature && (sessionId === null || prevSession === sessionId)) quiet()
  try {
    mkdirSync(dataDir(), { recursive: true })
    // Giữ tối đa 50 dự án gần nhất, để file không phình ra mãi.
    /* Gỡ mục cũ rồi mới thêm: ghi đè giữ nguyên VỊ TRÍ của khoá, nên dự án đang dùng vẫn bị coi là cũ nhất
       và bị loại khi có dự án thứ 51 - rồi bị nhắc lại y nguyên. */
    delete seen[cwd]
    const entries = Object.entries({ ...seen, [cwd]: { sig: signature, session: sessionId } }).slice(-50)
    writeFileSync(store, JSON.stringify({ byCwd: Object.fromEntries(entries) }), 'utf8')
  } catch {
    /* không ghi được thì thôi, vẫn nói */
  }

  const skipNote =
    skippedVersion > 0
      ? ` ${skippedVersion} bảng bị BỎ QUA vì khai hợp đồng khác "${CONTRACT}": ${skipped.join(', ')}. ` +
        'Công cụ này chưa đọc được định dạng đó - nâng plugin, hoặc sửa dòng khai nếu bảng thật sự là ' +
        `"${CONTRACT}".`
      : ''
  const unclosedNote =
    unclosed.length > 0
      ? ` ${unclosed.join(', ')}: có khối code (\`\`\`) hoặc \`<!--\` mở mà không đóng - mọi dòng sau chỗ mở ` +
        'không được đếm, nên con số có thể THIẾU. Đóng khối đó, hoặc chạy check-parity để thấy dòng mở.'
      : ''

  if (names.length === 0) {
    /* Chỉ có bảng version lạ / khối không đóng: vẫn phải nói, vì im ở đây nghĩa là người dùng tưởng
       mọi bảng đều sạch. */
    speak(`[html-to-code-handoff]${skipNote}${unclosedNote}`)
  }

  const total = names.reduce((s, n) => s + counts[n], 0)
  const detail = names.map((n) => `${n} (${counts[n]})`).join(', ')
  // Đường dẫn script phải lấy từ BIẾN MÔI TRƯỜNG, không viết ${CLAUDE_PLUGIN_ROOT} vào chuỗi:
  // ở file .mjs đó là nội suy JavaScript, và nó sẽ văng ReferenceError ngay khi hook chạy.
  const script = join(process.env.CLAUDE_PLUGIN_ROOT ?? '.', 'scripts', 'check-parity.mjs')
  speak(
    `[html-to-code-handoff] Còn ${total} dòng chưa xong trong bảng đối chiếu: ${detail}. ` +
      `Dòng TODO = chưa làm, MISSING = code thiếu so với thiết kế. ` +
      `Soát bằng: node "${script}" <file>` +
      skipNote +
      unclosedNote
  )
} catch {
  quiet()
}
