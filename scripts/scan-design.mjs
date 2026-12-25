#!/usr/bin/env node
/**
 * scan-design.mjs - sinh KHUNG bảng đối chiếu (parity table) từ một file thiết kế HTML.
 *
 * VÌ SAO LÀ SCRIPT: bước hay hỏng nhất khi chuyển thiết kế thành code không phải lúc viết code,
 * mà là lúc LIỆT KÊ xem thiết kế có những gì. Người (và agent) đọc markup rồi tưởng đã đủ, trong
 * khi hành vi nằm trong script: bảng tra cứu 4 nhánh mà code chỉ phủ 3, cờ phân quyền bị bỏ, nút
 * huỷ không hỏi lại. Liệt kê bằng mắt thì mỗi lần sót một chỗ khác nhau. Liệt kê bằng script thì
 * sót ở đâu cũng sót giống nhau - và vá được một lần cho mọi lần sau.
 *
 * Script này KHÔNG chấm điểm và KHÔNG đoán đúng/sai. Nó chỉ sinh ra các DÒNG của bảng, người (hoặc
 * agent ở vai Builder) điền cột Trạng thái. Dòng thừa thì xoá - rẻ hơn nhiều so với dòng thiếu.
 *
 * CHẠY:
 *   node scripts/scan-design.mjs design/screen.html
 *   node scripts/scan-design.mjs design/screen.html --out parity-screen.md
 *   node scripts/scan-design.mjs design/screen.html --json          # cho công cụ khác đọc
 *   node scripts/scan-design.mjs design/screen.html --quiet --out x.md
 *
 * MÃ THOÁT: 0 bình thường · 1 khi không đọc được file / không có đối số.
 *
 * GIỚI HẠN (đọc trước khi tin kết quả): đây là bộ dò theo mẫu chuỗi, không phải trình phân tích cú
 * pháp. Nó bỏ sót hành vi dựng bằng chuỗi động, bảng tra cứu tạo lúc chạy, hoặc mã đã rút gọn
 * (minify). Nó cũng có thể liệt kê thừa (một hằng số cấu hình trông giống bảng tra cứu). Coi đầu ra
 * là ĐIỂM KHỞI ĐẦU bắt buộc phải đọc lại, không phải bản kiểm kê cuối cùng. Xem references/limitations.md
 */

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { basename, relative, resolve, isAbsolute, join, sep } from 'node:path'
import { isArtifactLink, designProvenance } from './design-source.mjs'

/* Lấy từ check-parity.mjs, KHÔNG chép lại chuỗi. Hai bản chép tay của cùng một hằng số là đúng
   thứ gói này viết ra để chống: bên sinh và bên đọc lệch nhau thì không có gì hỏng ngay, nó chỉ
   lặng lẽ cảnh báo sai mãi. */
import { CONTRACT as PARITY_CONTRACT } from './check-parity.mjs'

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


/* ---------------------------------------------------------------- đối số */

/** Cờ cần giá trị mà bị bỏ trống (hoặc nuốt mất cờ kế tiếp) phải báo lỗi, không im lặng đi tiếp. */
function needValue(argv, i, flag) {
  const v = argv[i]
  if (v === undefined || v.startsWith('--')) {
    console.error(`Cờ ${flag} cần một giá trị.`)
    failExit(1)
  }
  return v
}

function parseArgs(argv) {
  const args = {
    file: null,
    out: null,
    outAuto: false,
    json: false,
    quiet: false,
    exitZero: false,
    force: false,
    prefix: 'M',
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--out') args.out = needValue(argv, ++i, '--out')
    else if (a === '--out-auto') args.outAuto = true
    else if (a === '--exit-zero') args.exitZero = true
    else if (a === '--force') args.force = true
    else if (a === '--json') args.json = true
    else if (a === '--quiet') args.quiet = true
    else if (a === '--id-prefix') args.prefix = needValue(argv, ++i, '--id-prefix')
    else if (a === '--help' || a === '-h') args.help = true
    else if (a.startsWith('--')) {
      // Cờ gõ sai KHÔNG được bỏ qua im lặng: hai công cụ anh em đã từ chối cờ lạ,
      // và hai script cùng gói mà hai chuẩn xử lý đối số chính là "hai bản lệch nhau".
      console.log(`Không biết cờ ${a}. Xem: node scripts/scan-design.mjs --help`)
      failExit(2)
    }
    else if (!a.startsWith('--') && !args.file) args.file = a
  }
  return args
}

const HELP = `scan-design.mjs - sinh khung bảng đối chiếu từ file thiết kế HTML

  node scripts/scan-design.mjs <file.html> [--out <file.md>] [--json] [--quiet]

  --out <file>    ghi bảng ra file thay vì in ra màn hình
  --out-auto      ghi ra ./parity-<tên-file-thiết-kế>.md
  --force         cho phép ghi đè một bảng ĐÃ ĐIỀN (mặc định từ chối)
  --json          in dữ liệu thô dạng JSON (cho công cụ khác)
  --quiet         không in tóm tắt ra stderr
  --id-prefix X   đổi tiền tố mã dòng (mặc định M -> M1, M2...)
  --exit-zero     luôn thoát 0, và đưa MỌI thông báo ra stdout.
                  Dùng khi kết quả được chèn thẳng vào một skill: mã thoát khác 0
                  có thể làm hỏng lượt gọi, và dòng ở stderr có thể không tới được agent.`

/* ------------------------------------------------- tách markup và script */

/** Gỡ chú thích HTML để không dò nhầm phần tử đã bị gỡ khỏi bản thiết kế. */
function stripHtmlComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat((m.match(/\n/g) || []).length))
}

/**
 * Mọi khối <script> kèm thuộc tính và dòng bắt đầu CỦA MÃ (không phải của thẻ mở).
 *
 * Lấy dòng của thẻ mở thì mọi số dòng báo ra lệch đúng bằng chiều cao thẻ mở - một thẻ có thuộc
 * tính trải bốn dòng làm cả bảng lệch 3. Số dòng sai còn tệ hơn không có số dòng: skill này bắt
 * người dùng nộp "bằng chứng theo cặp dòng thiết kế ↔ dòng code", mà một nửa cặp đó lại sai.
 */
function extractScripts(html) {
  const out = []
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const codeStart = m.index + m[0].indexOf('>') + 1
    out.push({ attrs: m[1] || '', code: m[2] || '', line: lineOf(html, codeStart) })
  }
  return out
}

function lineOf(text, index) {
  let line = 1
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === '\n') line += 1
  return line
}

/** Phần markup = tài liệu sau khi bỏ nội dung mọi script (giữ số dòng để báo đúng vị trí). */
function markupOnly(html) {
  return html.replace(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi, (m) =>
    '\n'.repeat((m.match(/\n/g) || []).length)
  )
}

/* ------------------------------------------------------------ markup dò */

const CLICKABLE_TAGS = ['button', 'a', 'select', 'summary', 'details']
const FIELD_TAGS = ['input', 'select', 'textarea']

function textInside(html, fromIndex, tag) {
  const close = html.toLowerCase().indexOf(`</${tag}`, fromIndex)
  if (close < 0) return ''
  return html
    .slice(fromIndex, close)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70)
}

function attr(tagText, name) {
  const m = tagText.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'))
  return m ? (m[2] ?? m[3] ?? '') : null
}

/** Phần tử bấm được: nút, liên kết, mục menu, thẻ có role/onclick/data-action. */
function findAffordances(markup) {
  const found = []
  const re = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi
  let m
  while ((m = re.exec(markup)) !== null) {
    const tag = m[1].toLowerCase()
    const attrs = m[2] || ''
    const role = attr(attrs, 'role')
    const hasHandler = /\bon(click|change|input|submit|keydown)\s*=/i.test(attrs)
    const dataAction = attr(attrs, 'data-action')
    const isClickable =
      CLICKABLE_TAGS.includes(tag) ||
      role === 'button' ||
      role === 'tab' ||
      role === 'menuitem' ||
      hasHandler ||
      dataAction !== null
    if (!isClickable) continue
    if (tag === 'select') continue // đã tính ở phần trường nhập
    const label =
      textInside(markup, m.index + m[0].length, tag) ||
      attr(attrs, 'aria-label') ||
      attr(attrs, 'title') ||
      dataAction ||
      ''
    found.push({
      kind: 'affordance',
      tag,
      label,
      detail: dataAction ? `data-action="${dataAction}"` : role ? `role="${role}"` : '',
      line: lineOf(markup, m.index),
    })
  }
  return dedupe(found, (f) => `${f.tag}|${f.label}|${f.detail}`)
}

/** Trường nhập: tên, kiểu, bắt buộc hay không. */
function findFields(markup) {
  const found = []
  const re = /<(input|select|textarea)\b([^>]*)>/gi
  let m
  while ((m = re.exec(markup)) !== null) {
    const tag = m[1].toLowerCase()
    const attrs = m[2] || ''
    const name = attr(attrs, 'name') || attr(attrs, 'id') || attr(attrs, 'data-field') || ''
    const type = tag === 'input' ? (attr(attrs, 'type') || 'text') : tag
    const required = /\brequired\b/i.test(attrs)
    const label = name || attr(attrs, 'placeholder') || attr(attrs, 'aria-label') || '(không tên)'
    found.push({
      kind: 'field',
      tag,
      label,
      detail: `${type}${required ? ' · bắt buộc' : ''}`,
      line: lineOf(markup, m.index),
    })
  }
  return dedupe(found, (f) => `${f.label}|${f.detail}`)
}

/** Thuộc tính data-* ở thẻ gốc hoặc thẻ script: thường là danh sách state demo bắt buộc phủ. */
function findDemoProps(html) {
  const found = []
  const re = /\bdata-(props|state|variants|modes)\s*=\s*("([^"]*)"|'([^']*)')/gi
  let m
  while ((m = re.exec(html)) !== null) {
    const raw = (m[3] ?? m[4] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    let keys = []
    try {
      const parsed = JSON.parse(raw)
      keys = Object.keys(parsed).map((k) => `${k}: ${JSON.stringify(parsed[k])}`)
    } catch {
      keys = [raw.slice(0, 120)]
    }
    for (const k of keys) {
      found.push({ kind: 'demo-state', label: k, detail: `data-${m[1]}`, line: lineOf(html, m.index) })
    }
  }
  return dedupe(found, (f) => f.label)
}

/* ------------------------------------------------------------ script dò */

/** Từ khoá của ngôn ngữ - `if (…) {` trông hệt một khai báo hàm nếu không lọc. */
const NOT_A_FUNCTION = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'constructor',
  'typeof', 'new', 'do', 'else', 'try', 'await', 'yield',
])

/**
 * Hàm trong mã hành vi - KHÔNG chỉ `onXxx`.
 *
 * Bản đầu chỉ bắt `onXxx` / `handleXxx`, nên bỏ sót hết hàm giữ luật: hàm tính quyền, hàm suy loại,
 * hàm kiểm tra dữ liệu. Đó đúng là chỗ nghiệp vụ nằm, và đúng là chỗ code hay làm thiếu. Thà liệt
 * kê thừa vài dòng (xoá mất mười giây) còn hơn thiếu một dòng (mất một vòng rà).
 */
function findHandlers(code, baseLine) {
  const found = []
  const patterns = [
    // phương thức của lớp, và hàm thường: `name(args) {`
    /(^|[\s;}])([A-Za-z_$][\w$]*)\s*\(([^)]{0,120})\)\s*\{/g,
    // hằng số mũi tên: `const name = (args) =>`
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^)]{0,120})\)\s*=>/g,
  ]
  for (const [i, re] of patterns.entries()) {
    let m
    while ((m = re.exec(code)) !== null) {
      const name = i === 0 ? m[2] : m[1]
      const args = i === 0 ? m[3] : m[2]
      if (!name || NOT_A_FUNCTION.has(name)) continue
      found.push({
        kind: 'handler',
        label: name,
        detail: args ? `tham số: ${args.trim().slice(0, 50)}` : '',
        line: baseLine + lineOf(code, m.index) - 1,
      })
    }
  }
  return dedupe(found, (f) => f.label)
}

/**
 * Đọc thân của một khối `{...}` bắt đầu tại `open`, có đếm độ sâu.
 *
 * VÌ SAO KHÔNG DÙNG REGEX: biểu thức không đếm được ngoặc lồng nhau. Một regex "không tham" sẽ dừng
 * ở dấu `}` ĐẦU TIÊN, nên với `{ FULL: { ... }, CUT: { ... } }` nó trả về thân của `FULL` và
 * bảng 4 nhánh bị đọc thành bảng của mấy khoá con. Đây đúng là lớp lỗi mà skill này tồn tại để
 * bắt, nên chỗ này không được làm ẩu.
 */
function readBalancedBlock(code, open) {
  let depth = 0
  let i = open
  let quote = null
  let comment = null
  for (; i < code.length; i += 1) {
    const c = code[i]
    const next = code[i + 1]
    if (comment === 'line') {
      if (c === '\n') comment = null
      continue
    }
    if (comment === 'block') {
      if (c === '*' && next === '/') {
        comment = null
        i += 1
      }
      continue
    }
    if (quote) {
      if (c === '\\') i += 1
      else if (c === quote) quote = null
      continue
    }
    if (c === '/' && next === '/') {
      comment = 'line'
      i += 1
      continue
    }
    if (c === '/' && next === '*') {
      comment = 'block'
      i += 1
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c
      continue
    }
    if (c === '{' || c === '[' || c === '(') depth += 1
    else if (c === '}' || c === ']' || c === ')') {
      depth -= 1
      if (depth === 0) return { body: code.slice(open + 1, i), end: i }
    }
  }
  return null
}

/** Khoá ở MỨC NGOÀI CÙNG của một thân object - khoá lồng bên trong không tính. */
function collectTopLevelKeys(body) {
  const keys = []
  let depth = 0
  let quote = null
  let comment = null
  let pending = ''
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i]
    const next = body[i + 1]
    if (comment === 'line') {
      if (c === '\n') comment = null
      continue
    }
    if (comment === 'block') {
      if (c === '*' && next === '/') {
        comment = null
        i += 1
      }
      continue
    }
    if (quote) {
      if (c === '\\') i += 1
      else if (c === quote) {
        quote = null
      } else if (depth === 0) pending += c
      continue
    }
    if (c === '/' && next === '/') {
      comment = 'line'
      i += 1
      continue
    }
    if (c === '/' && next === '*') {
      comment = 'block'
      i += 1
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      if (depth === 0) pending = ''
      quote = c
      continue
    }
    if (c === '{' || c === '[' || c === '(') {
      depth += 1
      continue
    }
    if (c === '}' || c === ']' || c === ')') {
      depth -= 1
      continue
    }
    if (depth !== 0) continue
    if (c === ',') {
      pending = ''
      continue
    }
    if (c === ':') {
      const key = pending.trim()
      if (/^[A-Za-z_$][\w$]*$/.test(key) && !keys.includes(key)) keys.push(key)
      pending = ''
      continue
    }
    pending += c
    if (pending.length > 80) pending = pending.slice(-80)
  }
  return keys
}

/** Tên không phải bảng nhánh hành vi - đã có nhóm riêng hoặc chỉ là túi cấu hình. */
const NOT_A_VARIANT_MAP = /^(state|props|style|styles|data|payload|params|headers|query|defaults?)$/i

/**
 * Bảng tra cứu: `const x = { KEY: {...}, KEY2: {...} }`.
 * MỖI KHOÁ LÀ MỘT BIẾN THỂ PHẢI PHỦ - đây là nguồn sót phổ biến nhất (bảng 4 nhánh, code phủ 3).
 */
function findLookupMaps(code, baseLine) {
  const found = []
  const re = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\{|\b(?:this\.)?([A-Za-z_$][\w$]*)\s*:\s*\{/g
  /* Bảng cha đã nuốt vùng văn bản của nó: mỗi nhánh con bên trong KHÔNG phải một bảng riêng.
     Không chặn chỗ này thì một bảng 4 nhánh hiện thành 5 dòng và bảng đối chiếu đầy nhiễu. */
  let claimedUntil = -1
  let m
  while ((m = re.exec(code)) !== null) {
    if (m.index < claimedUntil) continue
    const name = m[1] ?? m[2]
    if (!name || NOT_A_VARIANT_MAP.test(name)) continue
    const open = code.indexOf('{', m.index + (m[0].length - 1))
    const block = readBalancedBlock(code, open)
    if (!block) continue
    const keys = collectTopLevelKeys(block.body)
    if (keys.length < 2) continue
    claimedUntil = block.end
    found.push({
      kind: 'variant-map',
      label: name,
      detail: `${keys.length} nhánh: ${keys.join(' · ')}`,
      keys,
      line: baseLine + lineOf(code, m.index) - 1,
    })
  }
  return dedupe(found, (f) => `${f.label}|${f.detail}`)
}

/** Trường dữ liệu của màn: this.state = {...} hoặc useState. */
function findStateFields(code, baseLine) {
  const found = []
  const objState = /this\.state\s*=\s*\{/g
  let m
  while ((m = objState.exec(code)) !== null) {
    const block = readBalancedBlock(code, code.indexOf('{', m.index))
    if (!block) continue
    for (const k of collectTopLevelKeys(block.body)) {
      found.push({ kind: 'state', label: k, detail: 'this.state', line: baseLine + lineOf(code, m.index) - 1 })
    }
  }
  const hookState = /\b(?:const|let)\s*\[\s*([A-Za-z_$][\w$]*)\s*,\s*set[A-Z]\w*\s*\]\s*=\s*useState/g
  while ((m = hookState.exec(code)) !== null) {
    found.push({ kind: 'state', label: m[1], detail: 'useState', line: baseLine + lineOf(code, m.index) - 1 })
  }
  return dedupe(found, (f) => f.label)
}

/**
 * Nhánh điều kiện đáng kiểm: điều kiện nhắc tới quyền, chế độ chỉ đọc, trạng thái, rỗng, lỗi, tải.
 * Chỉ lấy nhóm từ khoá này để bảng không phình vì mọi câu `if` trong tệp.
 */
/*
 * Cẩn thận với `\b` ở cuối: bản đầu dùng `\bcanEdit\b`, nên KHÔNG khớp `canEditPerm()` - và đó
 * chính là điều kiện phân quyền của ví dụ mẫu, tức bộ dò bỏ sót đúng cái bẫy skill quảng cáo to
 * nhất. Dùng tiền tố mở (`can[A-Z]\w*`) thay vì tên đầy đủ, và không dùng cờ không phân biệt hoa
 * thường vì nó làm `[A-Z]` mất nghĩa.
 */
const BRANCH_WORDS = new RegExp(
  [
    '\\b(can|is|has|should|must)[A-Z]\\w*',
    '\\b(canEdit|canApprove|canDelete|readOnly|read_only|disabled|editable\\w*)\\b',
    '\\b(permissions?|roles?|status|state|mode|empty|errors?|loading|dirty|unsaved|touched|invalid|required)\\b',
    '\\.length\\s*===?\\s*0', // khối rỗng: `lines.length === 0`
  ].join('|')
)

function findBranches(code, baseLine) {
  const found = []
  /* Điều kiện đọc theo ĐỘ SÂU ngoặc: bản v0.3.0 dừng ở `)` đầu tiên, nên `if (!this.canSubmitPerm())`
     ra cột Mục `!this.canSubmitPerm(` - mất dấu đóng. Quá 160 ký tự chưa đóng thì cắt ở đó. */
  const re = /\bif\s*\(/g
  let m
  while ((m = re.exec(code)) !== null) {
    const start = m.index + m[0].length
    let depth = 1
    let end = start
    while (end < code.length && end - start <= 160 && depth > 0) {
      if (code[end] === '(') depth += 1
      else if (code[end] === ')') depth -= 1
      end += 1
    }
    const raw = depth === 0 ? code.slice(start, end - 1) : code.slice(start, start + 160)
    if (raw.trim().length < 3) continue
    const cond = raw.replace(/\s+/g, ' ').trim()
    if (!BRANCH_WORDS.test(cond)) continue
    found.push({
      kind: 'branch',
      label: cond.slice(0, 90),
      detail: '',
      line: baseLine + lineOf(code, m.index) - 1,
    })
  }
  /* Gộp theo CẢ dòng: cùng một điều kiện xuất hiện ở hai chỗ là hai thứ phải dựng riêng - ví dụ
     kiểm quyền ở hàm chặn sửa và kiểm quyền ở hàm vẽ (một cái khoá thao tác, một cái đổi cả màn).
     Gộp theo mỗi tên thì mất chỗ thứ hai, mà chỗ thứ hai mới là chỗ hay quên. */
  return dedupe(found, (f) => `${f.label}@${f.line}`).slice(0, 40)
}

/**
 * Thông báo cho người dùng: toast / alert / confirm - mỗi câu là một hành vi phải dựng.
 *
 * Nối cả chuỗi ghép: `'Còn ' + n + ' dòng chưa ghi lý do.'`. Bản đầu chỉ lấy đoạn literal đầu tiên
 * nên sinh ra một dòng tên là `Còn ` - trông như bộ dò hỏng, và người ta xoá nhầm nó.
 */
function findMessages(code, baseLine) {
  const found = []
  const re = /\b(toast|notify|alert|confirm|message)\s*(?:\.\w+\s*)?\(\s*([^)\n]{2,200})/g
  let m
  while ((m = re.exec(code)) !== null) {
    const expr = m[2]
    const parts = [...expr.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map(
      (p) => p[1] ?? p[2] ?? p[3] ?? ''
    )
    if (parts.length === 0) continue
    // Chỗ ghép biến thì đánh dấu bằng … để người đọc biết câu thật có phần động.
    const text = parts.join('…').trim().slice(0, 90)
    if (text.length < 2) continue
    found.push({
      kind: 'message',
      label: text,
      detail: m[1],
      line: baseLine + lineOf(code, m.index) - 1,
    })
  }
  return dedupe(found, (f) => `${f.detail}|${f.label}`)
}

/* ---------------------------------------------------------------- chung */

function dedupe(items, keyOf) {
  const seen = new Set()
  const out = []
  for (const it of items) {
    const k = keyOf(it)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(it)
  }
  return out
}

const GROUPS = [
  { kind: 'field', title: '(a) Trường nhập' },
  { kind: 'affordance', title: '(b) Phần tử bấm được - ghi HÀNH VI thật, không ghi "có nút"' },
  { kind: 'variant-map', title: '(c) Bảng nhánh - MỖI KHOÁ là một biến thể phải phủ' },
  { kind: 'handler', title: '(d) Hàm xử lý' },
  { kind: 'branch', title: '(e) Điều kiện ẩn / hiện / khoá' },
  { kind: 'state', title: '(f) Trường dữ liệu của màn' },
  { kind: 'demo-state', title: '(g) State demo do người thiết kế khai - phải phủ hết' },
  { kind: 'message', title: '(h) Thông báo / hỏi lại' },
]

export function scanDesign(html, { prefix = 'M' } = {}) {
  const clean = stripHtmlComments(html)
  const markup = markupOnly(clean)
  const scripts = extractScripts(clean)

  const items = [
    ...findFields(markup),
    ...findAffordances(markup),
    ...findDemoProps(clean),
  ]
  for (const s of scripts) {
    items.push(
      ...findLookupMaps(s.code, s.line),
      ...findHandlers(s.code, s.line),
      ...findBranches(s.code, s.line),
      ...findStateFields(s.code, s.line),
      ...findMessages(s.code, s.line)
    )
  }

  const ordered = []
  for (const g of GROUPS) for (const it of items) if (it.kind === g.kind) ordered.push(it)
  ordered.forEach((it, i) => {
    it.id = `${prefix}${i + 1}`
  })

  return {
    items: ordered,
    scriptCount: scripts.length,
    hasBehaviourSource: scripts.some((s) => s.code.trim().length > 200),
    counts: Object.fromEntries(GROUPS.map((g) => [g.kind, ordered.filter((i) => i.kind === g.kind).length])),
  }
}

/* ------------------------------------------------------------- kết xuất */

function escapeCell(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

export function toMarkdown(result, sourceName, { sourceWarning = null } = {}) {
  const L = []
  L.push(`# Bảng đối chiếu - ${sourceName}`)
  L.push('')
  /* Nguồn thiết kế có vấn đề (chưa đối chiếu mã băm, đã đổi, không có trong sổ) thì câu NHẮC nằm
     NGAY TRONG bảng - bảng không bao giờ được trông như dựng từ dữ liệu đủ khi dữ liệu chưa chắc đủ. */
  if (sourceWarning) {
    L.push(`> **NHẮC - nguồn thiết kế chưa chắc đủ:** ${sourceWarning}. Đối chiếu lại file thiết kế với nguồn`)
    L.push(`> (\`design-source.mjs verify\`, hoặc tải file gốc) trước khi tin các dòng dưới.`)
    L.push('')
  }
  L.push(`> KHUNG do \`scan-design.mjs\` sinh. Mỗi dòng phải có Trạng thái trước khi coi màn là xong.`)
  L.push(
    `> Năm trạng thái: \`DONE\` đã dựng và đã đối chiếu · \`MISSING\` code thiếu hoặc làm khác thiết kế, ` +
      `KHÔNG cố ý (việc phải sửa) · \`DIFF\` lệch CÓ chủ ý (ghi ở Danh sách lệch) · \`BLOCKED\` chờ phía ` +
      `máy chủ hoặc chờ câu trả lời (ghi ở Danh sách lệch) · \`TODO\` chưa làm.`
  )
  L.push(
    `> Tách \`MISSING\` khỏi \`DIFF\` là việc đáng làm: gộp hai thứ lại thì người quyết phải lọc tay cả ` +
      `chục dòng mới thấy vài dòng chết người.`
  )
  L.push(`> Dòng do máy dò nhầm thì xoá và ghi một dòng lý do ở cuối - đừng để trống.`)
  L.push('')
  /* Bảng thông tin đầu file. Dòng "Hợp đồng" là dấu version của định dạng - xem docs/interop.md.
     KHÔNG có nó thì mọi bảng vừa sinh ra đã bị chính check-parity nhắc là "thiếu khai hợp đồng",
     tức công cụ tự mắng sản phẩm của mình. Bảng này không có cột "Trạng thái" nên bộ đọc không
     nhầm nó với một bảng dòng. */
  L.push('| | |')
  L.push('|---|---|')
  L.push(`| Nguồn thiết kế | \`${sourceName}\` |`)
  L.push(`| Hợp đồng | ${PARITY_CONTRACT} |`)
  /* Người duyệt: điều kiện vào Pha 2. Sinh sẵn "(chưa duyệt)" để người duyệt chỉ việc ghi tên + ngày,
     và để `check-parity --require-review` kiểm được bằng script thay vì để model đoán. */
  L.push('| Người duyệt | (chưa duyệt) |')
  /* Chạy kiểm: chỗ ghi bằng chứng đã chạy bộ kiểm, để DONE không còn là chữ tự khai trần. Thiếu nó
     thì `check-parity --require-done` đỏ khi có dòng DONE - xem docs/interop.md mục 1. */
  L.push('| Chạy kiểm | (chưa chạy) |')
  /* Quy trình: NGƯỜI DUYỆT chọn khi ký bảng - "đủ" (có Pha 3, vai khác chấm) hay "nhẹ" (bỏ Pha 3, cho màn nhỏ).
     Sinh sẵn "đủ" để thiếu quyết định thì đi đường soát nhiều hơn - xem docs/decisions/0006-che-do-nhe.md. */
  L.push('| Quy trình | đủ |')
  L.push('')
  if (!result.hasBehaviourSource) {
    L.push(
      '> ⚠ Không thấy mã hành vi nhúng trong file này. Nghiệp vụ KHÔNG nằm trong bản thiết kế: lấy từ đặc tả hoặc hỏi người ra yêu cầu, đừng đoán theo markup. Xem references/source-static-mockup.md'
    )
    L.push('')
  }
  for (const g of GROUPS) {
    const rows = result.items.filter((i) => i.kind === g.kind)
    if (rows.length === 0) continue
    L.push(`## ${g.title}`)
    L.push('')
    L.push('| # | Mục | Chi tiết dò được | Dòng | Hành vi đúng phải là gì | Trạng thái |')
    L.push('|---|-----|------------------|------|-------------------------|------------|')
    for (const r of rows) {
      L.push(`| ${r.id} | ${escapeCell(r.label)} | ${escapeCell(r.detail)} | ${r.line} |  | TODO |`)
    }
    L.push('')
  }
  L.push('## Danh sách lệch (cần người quyết)')
  L.push('')
  L.push('| # | Lệch chỗ nào | Vì sao | Xử lý tạm |')
  L.push('|---|--------------|--------|-----------|')
  L.push('|  |  |  |  |')
  L.push('')
  L.push('## State đã chạy và xem tận mắt')
  L.push('')
  L.push('- [ ] Tạo mới - trống và điền đủ')
  L.push('- [ ] Sửa - nạp sẵn từ một bản ghi có thật, so từng ô')
  L.push('- [ ] Rỗng - mỗi bảng, mỗi thẻ')
  L.push('- [ ] Lỗi nhập liệu - thiếu ô bắt buộc, giá trị sai')
  L.push('- [ ] Mỗi công tắc ở cả hai vị trí')
  L.push('- [ ] Mỗi khoá của mỗi bảng nhánh ở mục (c)')
  L.push('- [ ] Mỗi hộp thoại, mỗi câu hỏi lại, mỗi thông báo ở mục (h)')
  L.push('- [ ] Đang tải - trước khi dữ liệu về')
  L.push('- [ ] Không có quyền sửa')
  L.push('')
  return L.join('\n')
}

/* ----------------------------------------------------------------- main */

/**
 * Bảng này đã có người điền tay chưa?
 *
 * Khung do script sinh có cột "Hành vi đúng phải là gì" TRỐNG ở mọi dòng và trạng thái TODO ở mọi
 * dòng. Chỉ cần một dòng có chữ trong cột đó, hoặc một trạng thái khác TODO, là đã có công người.
 */
export function hasFilledBehaviour(text) {
  /*
   * Đọc cột theo TÊN ở hàng tiêu đề, không theo vị trí. Bản cũ lấy ô cuối làm trạng thái, ô áp chót làm hành vi:
   * bảng có thêm cột (references/existing-screen.md cho phép) hay ô trạng thái để trống bị coi là CHƯA điền, và
   * `scan` ghi đè mất công người điền (bài thi bug nội bộ 2026-12-24).
   *
   * Chỉ một thứ được coi là "chưa điền": dòng có mã, trạng thái TODO, cột hành vi trống. Mọi thứ khác - trạng thái
   * khác TODO kể cả để trống, dòng có mã mà không thuộc bảng nào có cột "Trạng thái" - đều tính là đã có công người:
   * đoán sai về phía này chỉ tốn một lần gõ --force, đoán sai về phía kia là mất dữ liệu.
   */
  let statusCol = -1
  let behaviourCol = -1
  for (const raw of text.replaceAll('\r\n', '\n').split('\n')) {
    const line = raw.trim()
    if (!line.startsWith('|')) {
      statusCol = -1
      behaviourCol = -1
      continue
    }
    const cells = line
      .replaceAll('\\|', '\u0000')
      .split('|')
      .slice(1, -1)
      .map((c) => c.replace(/[*_`]/g, '').trim())
    const names = cells.map((c) => c.normalize('NFC').toLowerCase())
    const s = names.indexOf('trạng thái')
    if (s >= 0) {
      statusCol = s
      behaviourCol = names.findIndex((c) => c.startsWith('hành vi'))
      continue
    }
    if (!/^[A-Za-z]+-?\d+$/.test(cells[0] ?? '')) continue // dòng kẻ, bảng thông tin, dòng không có mã
    if (statusCol < 0) return true
    if (!/^TODO$/i.test(cells[statusCol] ?? '')) return true
    if (behaviourCol >= 0 && (cells[behaviourCol] ?? '').replace(/[-–—.\s]/g, '').length > 0) return true
  }
  return false
}

/** ./parity-<tên-file-không-đuôi>.md - tên màn suy từ tên file thiết kế. */
export function autoOutName(file) {
  const base = basename(file).replace(/\.[a-z0-9]+$/i, '')
  const slug = base.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'man'
  return `parity-${slug}.md`
}

/**
 * Tên nguồn ghi vào bảng: ĐƯỜNG DẪN tương đối với thư mục làm việc, không chỉ tên file.
 *
 * Bản trước ghi `basename`, nên `admin/danh-sach.html` và `kho/danh-sach.html` cho ra hai bảng
 * cùng khai "Nguồn thiết kế: danh-sach.html" - không phân biệt được bảng nào đối chiếu màn nào.
 * Một người dùng thử độc lập chỉ ra. File nằm ngoài thư mục làm việc thì giữ nguyên như người dùng
 * gõ, vì một đường dẫn bắt đầu bằng `../../` không giúp ai nhận ra màn nào.
 */
export function sourceLabel(file, cwd = process.cwd()) {
  const rel = relative(cwd, resolve(cwd, file))
  const shown = rel === '' || rel.startsWith('..') || isAbsolute(rel) ? file : rel
  return shown.split('\\').join('/')
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  // --exit-zero: lượt gọi skill không được hỏng vì script, và stderr có thể không tới được agent.
  const bye = (code) => process.exit(args.exitZero ? 0 : code)
  const say = (s) => (args.exitZero ? console.log(s) : console.error(s))

  if (args.help || !args.file) {
    console.log(HELP)
    if (!args.help) {
      say('Thiếu đường dẫn file thiết kế.')
      return bye(1)
    }
    process.exit(0)
  }
  /*
   * Link thiết kế (nút bàn giao dán link vào lời nhắn) không phải file. Script không mạng, không
   * đăng nhập - nên nó KHÔNG tải, mà nói đúng đường đi tiếp. Trước đây link rơi vào nhánh "không
   * đọc được file", và câu "kiểm lại đường dẫn" dắt người dùng đi sai hướng.
   */
  if (isArtifactLink(args.file)) {
    say('Đây là link thiết kế, không phải file. Script này không tải link (không mạng, không đăng nhập).')
    say('Làm theo mục "Nguồn là link thiết kế" của skill scan:')
    say('  1. Đọc file của thiết kế từ link bằng Claude Code, lưu NGUYÊN BYTE ra đĩa.')
    say('  2. node design-source.mjs import --from <thư mục đã lưu> --source <link> --expect <file>=<sha256> …')
    say('  3. Quét từng màn trong design/.')
    say('Không đọc được link: tải file gốc của thiết kế vào dự án, rồi quét file .html đó.')
    return bye(1)
  }
  if (existsSync(args.file) && statSync(args.file).isDirectory()) {
    const pages = []
    const walk = (dir, pre) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name), `${pre}${e.name}/`)
        else if (/\.html?$/i.test(e.name)) pages.push(`${pre}${e.name}`)
      }
    }
    walk(args.file, '')
    pages.sort()
    say(`${args.file} là thư mục. Script quét MỘT màn mỗi lần - chạy lại với từng file:`)
    for (const p of pages) say(`  ${join(args.file, p).split(sep).join('/')}`)
    if (pages.length === 0) say('  (không có file .html nào trong thư mục này)')
    return bye(1)
  }
  let html
  try {
    html = readFileSync(args.file, 'utf8')
  } catch (err) {
    say(`Không đọc được file: ${args.file}\n${err.message}`)
    say('Kiểm lại đường dẫn, rồi chạy lại lệnh này bằng tay.')
    return bye(1)
  }

  const result = scanDesign(html, { prefix: args.prefix })
  const prov = designProvenance(args.file)
  const sourceWarning = prov?.problem ?? null
  if (sourceWarning) result.sourceWarning = sourceWarning

  const text = args.json
    ? JSON.stringify(result, null, 2) + '\n'
    : toMarkdown(result, sourceLabel(args.file), { sourceWarning })
  if (sourceWarning) say(`NHẮC - nguồn thiết kế chưa chắc đủ: ${sourceWarning}. Câu này đã ghi vào đầu bảng.`)

  const outPath = args.out ?? (args.outAuto ? autoOutName(args.file) : null)

  if (outPath) {
    /*
     * KHÔNG GHI ĐÈ IM LẶNG MỘT BẢNG ĐÃ ĐIỀN.
     *
     * Cột "Hành vi đúng phải là gì" là thứ đắt nhất trong cả quy trình - nó là công người đọc
     * thiết kế và suy ra luật. Chạy lại Pha 1 sau khi thiết kế đổi là việc hoàn toàn tự nhiên,
     * và trước đây nó xoá trắng toàn bộ cột đó: không hỏi, không sao lưu, không một dòng cảnh báo.
     *
     * File RỖNG hoặc chỉ có khung chưa điền thì ghi đè thoải mái - không mất gì.
     */
    if (existsSync(outPath) && !args.force && hasFilledBehaviour(readFileSync(outPath, 'utf8'))) {
      say(`${outPath} đã có, và trong đó đã có hành vi được điền tay. KHÔNG ghi đè.`)
      say('Cột "Hành vi đúng phải là gì" là công đọc thiết kế - ghi đè là mất hết.')
      say('Chọn một: --out <tên khác> để so hai bản, hoặc --force nếu thật sự muốn bỏ bản cũ.')
      return bye(1)
    }
    try {
      writeFileSync(outPath, text, 'utf8')
    } catch (err) {
      say(`Không ghi được ${outPath}: ${err.message}`)
      say('Kiểm lại thư mục đích có tồn tại không.')
      return bye(1)
    }
  } else {
    console.log(text)
  }

  if (!args.quiet) {
    const c = result.counts
    const variantKeys = result.items
      .filter((i) => i.kind === 'variant-map')
      .reduce((n, i) => n + (i.keys?.length ?? 0), 0)
    say(
      [
        `Đã dò ${result.items.length} dòng từ ${basename(args.file)}:`,
        `  trường nhập ${c.field} · bấm được ${c.affordance} · bảng nhánh ${c['variant-map']} (${variantKeys} khoá)`,
        `  hàm xử lý ${c.handler} · điều kiện ${c.branch} · dữ liệu màn ${c.state} · state demo ${c['demo-state']} · thông báo ${c.message}`,
        result.hasBehaviourSource
          ? '  Có mã hành vi nhúng - nghiệp vụ lấy từ đó, không lấy từ markup.'
          : '  KHÔNG có mã hành vi nhúng - nghiệp vụ phải lấy từ đặc tả hoặc hỏi.',
        outPath ? `  Đã ghi: ${outPath}` : '',
        outPath
          ? `  Bước tiếp: mở ${outPath}, điền cột "Hành vi đúng phải là gì", rồi đưa người xem.`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('scan-design.mjs')) {
  main()
}
