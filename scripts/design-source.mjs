#!/usr/bin/env node
/**
 * design-source.mjs - đưa file thiết kế đã tải về vào `design/` của dự án, và ghi lại nguồn.
 *
 *   node scripts/design-source.mjs import --from <thư-mục> --source <link-hoặc-nhãn>
 *        [--to design] [--expect <đường-dẫn>=<sha256>]... [--force] [--exit-zero]
 *   node scripts/design-source.mjs verify [--to design] [--exit-zero]
 *
 * Vì sao có script này, thay vì để model tự chép file:
 *
 * 1. **Không gõ lại nội dung.** Công cụ đọc link thiết kế lưu file ra một thư mục tạm của chính nó.
 *    Model mà đọc file rồi viết lại thì có thể mất chữ, mất dấu, cụt đuôi - và không có gì đỏ.
 *    Script chép nguyên byte.
 * 2. **Đối chiếu mã băm với nguồn.** `--expect` nhận mã băm mà công cụ báo cho từng file. Lệch một
 *    file là KHÔNG chép file nào. Không có `--expect` thì vẫn chép, nhưng in NHẮC và ghi
 *    `"verified": false` - không bao giờ nói "đã đối chiếu" khi chưa đối chiếu.
 * 3. **Không ghi đè im lặng.** File đã có ở `design/` mà khác nội dung thì từ chối cả lượt (cần
 *    `--force`) - người dùng có thể đã sửa tay file đó.
 * 4. **Chạy lại không cần dán lại link.** `design/sources.json` ghi nguồn + mã băm từng file;
 *    `verify` cho biết file nào đã đổi / mất so với lúc tải.
 * 5. Thư mục tạm của công cụ nằm ngoài thư mục làm việc: chép bằng lệnh `cp` thường bị chặn khi
 *    chạy không tương tác (đã đo). Một lệnh `node` của plugin thì skill miễn hỏi được.
 * 6. **Khóa chia sẻ không vào sổ** (v0.4.1). Link claude.ai bị bỏ phần `?…` / `#…` trước khi ghi và
 *    trước khi in; `verify` nhắc khi sổ cũ còn khóa.
 *
 * Mã thoát: 0 đạt · 1 kiểm không đạt / lỗi dữ liệu · 2 sai đối số. `--exit-zero` luôn thoát 0
 * (in thông báo ra stdout) - dùng khi script được gọi từ thân skill.
 *
 * Không mạng, không phụ thuộc: script KHÔNG tải link. Việc đọc link là của Claude Code.
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SOURCES_FILE = 'sources.json'
export const SOURCES_VERSION = 1

/**
 * Link thiết kế dạng artifact của claude.ai (link xem, hoặc link do nút bàn giao sinh ra).
 * Chỉ nhận ra để BÁO - script không mở link.
 */
export function isArtifactLink(s) {
  return typeof s === 'string' && /^https?:\/\/claude\.ai\/(?:code\/)?artifact\/[A-Za-z0-9_-]+/.test(s.trim())
}

/*
 * Link của claude.ai (mọi dạng: xem, bàn giao, công khai) giữ định danh ở PHẦN ĐƯỜNG DẪN. Phần `?…` và `#…`
 * là khóa chia sẻ (`sk=`) và vị trí trang - mà link CÓ KHÓA thì người ngoài tổ chức cũng mở được. v0.4.0 ghi
 * nguyên link vào `sources.json`, file hay bị commit. Nguồn khác (nhãn, tên file, link dịch vụ khác) giữ
 * nguyên: ở đó phần sau `?` / `#` có thể chính là định danh, cắt đi là gộp nhầm hai nguồn.
 */
const CLAUDE_LINK = /^https?:\/\/(?:[A-Za-z0-9-]+\.)*claude\.ai(?:[/?#]|$)/i

/** Nguồn sẽ ghi vào sổ và in ra: link claude.ai thì bỏ từ `?` hoặc `#` tới hết; nguồn khác trả nguyên. */
export function cleanSource(s) {
  if (typeof s !== 'string' || !CLAUDE_LINK.test(s.trim())) return s
  return s.trim().replace(/[?#][\s\S]*$/, '')
}

/** Nguồn (thường là trong sổ cũ) còn phần `?…` / `#…` mà `cleanSource` sẽ bỏ. */
export function hasLinkSecret(s) {
  return typeof s === 'string' && cleanSource(s) !== s.trim()
}

/** Đọc sổ nguồn: bỏ BOM (Notepad, PowerShell 5.1 ghi kèm) rồi mới parse - ba chỗ đọc dùng chung một cách. */
function readBook(p) {
  return JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
}

export function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

/** Đường dẫn tương đối, luôn dùng `/`, không được thoát ra ngoài thư mục gốc. */
export function safeRel(p) {
  const norm = p.replaceAll('\\', '/').replace(/^\.\//, '')
  if (norm === '' || norm.startsWith('/') || /^[A-Za-z]:/.test(norm)) return null
  if (norm.split('/').some((part) => part === '..' || part === '')) return null
  return norm
}

function listFiles(root) {
  const out = []
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile()) out.push(relative(root, p).split(sep).join('/'))
    }
  }
  walk(root)
  return out.sort()
}

function parseArgs(argv) {
  // Tên lệnh là đối số đầu tiên KHÔNG phải cờ; cờ đọc ở mọi vị trí (kể cả trước tên lệnh).
  const args = { cmd: null, from: null, to: 'design', source: null, expect: [], force: false, exitZero: false }
  const errors = []
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    const val = () => {
      const v = argv[i + 1]
      if (v === undefined || v.startsWith('--')) {
        errors.push(`Cờ ${a} cần một giá trị.`)
        return null
      }
      i += 1
      return v
    }
    if (a === '--from') args.from = val()
    else if (a === '--to') args.to = val()
    else if (a === '--source') args.source = val()
    else if (a === '--expect') {
      const v = val()
      if (v === null) continue
      const eq = v.lastIndexOf('=')
      const path = eq > 0 ? safeRel(v.slice(0, eq)) : null
      const hash = eq > 0 ? v.slice(eq + 1).trim().toLowerCase() : ''
      if (!path || !/^[0-9a-f]{64}$/.test(hash)) errors.push(`--expect phải dạng <đường-dẫn-tương-đối>=<sha256 64 ký tự hex>: ${v}`)
      else args.expect.push({ path, sha256: hash })
    } else if (a === '--force') args.force = true
    else if (a === '--exit-zero') args.exitZero = true
    else if (a === '--help' || a === '-h') args.help = true
    else if (!a.startsWith('-') && args.cmd === null) args.cmd = a
    else errors.push(`Không biết đối số ${a}.`)
  }
  return { args, errors }
}

const HELP = `design-source.mjs - đưa file thiết kế đã tải về vào design/ và ghi lại nguồn

  node scripts/design-source.mjs import --from <thư-mục> --source <link-hoặc-nhãn>
       [--to design] [--expect <đường-dẫn>=<sha256>]... [--force] [--exit-zero]
  node scripts/design-source.mjs verify [--to design] [--exit-zero]

  import
      Chép NGUYÊN BYTE mọi file trong <thư-mục> vào <to>/ (giữ đường dẫn tương đối), rồi ghi
      <to>/sources.json. --expect (lặp lại được): mã băm mà nguồn báo cho từng file - lệch một file
      là không chép gì. File đích đã có mà khác nội dung: từ chối cả lượt, trừ khi --force.
      --source là link claude.ai thì phần ?… và #… (khóa chia sẻ sk=) bị bỏ trước khi ghi và in.
  verify
      So file trong <to>/ với mã băm ghi ở <to>/sources.json: file nào đã đổi, file nào mất.
      Nhắc khi sổ còn link kèm khóa chia sẻ (sổ ghi bởi bản 0.4.0), và chỉ cách gỡ.

  --exit-zero   luôn thoát 0, in mọi thông báo ra stdout (dùng trong thân skill)

Mã thoát: 0 đạt · 1 kiểm không đạt · 2 sai đối số.`

/* ------------------------------------------------------------------ import */

export function runImport({ from, to, source: rawSource, expect, force }) {
  const lines = []
  if (!from || !rawSource) return { code: 2, lines: ['import cần --from <thư-mục> và --source <link-hoặc-nhãn>.'] }
  // Bỏ khóa NGAY ĐẦU: từ đây trở xuống không chỗ nào - sổ, dòng in, nhánh lỗi - thấy được link gốc.
  const source = cleanSource(rawSource)
  const stripped = hasLinkSecret(rawSource)
  if (!existsSync(from) || !statSync(from).isDirectory()) {
    return { code: 1, lines: [`Không thấy thư mục nguồn: ${from}`] }
  }
  const files = listFiles(from)
  if (files.length === 0) return { code: 1, lines: [`Thư mục nguồn rỗng: ${from} - chưa có file nào được lưu ra đĩa.`] }
  /*
   * Không file nào tên `sources.json` được vào `design/`, ở BẤT KỲ cấp nào, không phân biệt hoa / thường.
   * Ở gốc: trên Windows `SOURCES.JSON` chép đè đúng file sổ. Ở thư mục con: một sổ lồng (đúng khuôn, ghi
   * "đã đối chiếu") thành sổ GẦN NHẤT của file bên cạnh nó, che sổ thật - bảng dựng từ file chưa đối chiếu
   * mà không có câu NHẮC (hai lượt kiểm độc lập M1).
   */
  const clash = files.find((f) => f.split('/').pop().toLowerCase() === SOURCES_FILE)
  if (clash) {
    return { code: 1, lines: [`Nguồn có file ${clash} - trùng tên file sổ nguồn (${SOURCES_FILE}) của design/. Không chép.`] }
  }

  const hashes = new Map(files.map((f) => [f, sha256(readFileSync(join(from, f)))]))

  // 1. Đối chiếu với mã băm nguồn báo - TRƯỚC khi chép bất cứ gì.
  const bad = []
  for (const e of expect) {
    if (!hashes.has(e.path)) bad.push(`  thiếu: ${e.path} (nguồn có, thư mục đã lưu không có)`)
    else if (hashes.get(e.path) !== e.sha256) bad.push(`  lệch mã băm: ${e.path}`)
  }
  if (bad.length > 0) {
    return {
      code: 1,
      lines: [
        `KHÔNG chép: ${bad.length} file không khớp mã băm nguồn báo.`,
        ...bad,
        'File lưu ra có thể bị cụt hoặc lấy nhầm phiên bản. Đọc lại link rồi chạy lại.',
      ],
    }
  }
  const expected = new Set(expect.map((e) => e.path))
  const extra = expect.length > 0 ? files.filter((f) => !expected.has(f)) : []

  // 2. Không ghi đè im lặng.
  const conflicts = []
  for (const f of files) {
    const dest = join(to, f)
    if (existsSync(dest) && sha256(readFileSync(dest)) !== hashes.get(f)) conflicts.push(f)
  }
  if (conflicts.length > 0 && !force) {
    return {
      code: 1,
      lines: [
        `KHÔNG chép: ${conflicts.length} file đã có ở ${to}/ với nội dung KHÁC (có thể đã sửa tay):`,
        ...conflicts.map((f) => `  ${f}`),
        'Muốn thay bằng bản vừa tải: thêm --force. Muốn giữ cả hai: dùng --to <thư mục khác>.',
      ],
    }
  }

  // 3. Chép nguyên byte.
  let copied = 0
  let same = 0
  for (const f of files) {
    const dest = join(to, f)
    if (existsSync(dest) && sha256(readFileSync(dest)) === hashes.get(f)) {
      same += 1
      continue
    }
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(join(from, f), dest)
    copied += 1
  }

  // 4. Ghi sổ nguồn - thay mục cùng nguồn, giữ các nguồn khác.
  const sourcesPath = join(to, SOURCES_FILE)
  let book = { v: SOURCES_VERSION, sources: [] }
  if (existsSync(sourcesPath)) {
    try {
      book = readBook(sourcesPath)
      if (!Array.isArray(book.sources)) throw new Error('thiếu mảng "sources"')
    } catch (err) {
      return {
        code: 1,
        lines: [`Đã chép ${copied} file, nhưng ${sourcesPath} hỏng (${err.message}) - KHÔNG ghi đè nó. Sửa tay hoặc xoá rồi chạy lại.`],
      }
    }
  }
  /*
   * "verified" xét TỪNG FILE. Bản đầu ghi true cho cả nguồn khi có bất kỳ --expect nào, nên một
   * file thừa chưa đối chiếu (có thể cụt) cũng mang nhãn "đã đối chiếu" mãi trong sổ, và `verify`
   * về sau báo "Khớp" không một lời nhắc (kiểm độc lập M1, lỗi nặng A).
   */
  const unverifiedFiles = files.filter((f) => !expected.has(f))
  const verified = unverifiedFiles.length === 0
  const entry = {
    source,
    importedAt: new Date().toISOString(),
    verified,
    files: files.map((f) => ({ path: f, sha256: hashes.get(f), bytes: statSync(join(from, f)).size, verified: expected.has(f) })),
  }
  book.v = SOURCES_VERSION
  /*
   * So nguồn ở dạng đã bỏ khóa: sổ v0.4.0 ghi link KÈM khóa, nên cùng một thiết kế (kể cả dán với khóa khác
   * nhau) là cùng một nguồn - thay mọi mục cũ của nó, không thêm mục trùng.
   */
  book.sources = [...book.sources.filter((s) => cleanSource(s?.source) !== source), entry]
  writeFileSync(sourcesPath, JSON.stringify(book, null, 2) + '\n', 'utf8')

  lines.push(`Đã đưa ${files.length} file vào ${to}/ (chép ${copied}, đã có y hệt ${same}). Sổ nguồn: ${sourcesPath.split(sep).join('/')}`)
  if (conflicts.length > 0) lines.push(`  --force: đã thay ${conflicts.length} file có nội dung khác: ${conflicts.join(', ')}`)
  if (expected.size > 0) lines.push(`  Mã băm: ${expected.size}/${files.length} file đối chiếu với nguồn báo - khớp cả ${expected.size}.`)
  if (expect.length === 0) {
    lines.push('NHẮC: chưa đối chiếu với mã băm của nguồn (không có --expect) - file có thể thiếu hoặc cụt')
    lines.push('  mà không ai biết. Sổ nguồn ghi "verified": false.')
  } else if (extra.length > 0) {
    lines.push(`NHẮC: ${extra.length} file trong thư mục nguồn không có trong --expect - vẫn chép, nhưng CHƯA đối chiếu`)
    lines.push(`  (sổ ghi "verified": false cho các file đó): ${extra.join(', ')}`)
    lines.push('  Kiểm lại có lấy nhầm thư mục không, hoặc thêm --expect cho chúng.')
  }
  if (CLAUDE_LINK.test(source)) {
    if (stripped) lines.push(`NHẮC: đã bỏ phần ?… và #… của link trước khi ghi ${SOURCES_FILE} - khóa chia sẻ (sk=) nằm ở đó.`)
    else lines.push(`NHẮC: ${SOURCES_FILE} ghi link thiết kế.`)
    lines.push('  Link có khóa chia sẻ thì người ngoài tổ chức cũng mở được - đừng dán link có khóa vào repo, issue,')
    lines.push('  commit hay ảnh chụp. Link không khóa vẫn trỏ tới thiết kế của bạn: repo công khai thì cân nhắc')
    lines.push(`  đưa ${SOURCES_FILE} vào .gitignore.`)
  }
  const screens = files.filter((f) => /\.html?$/i.test(f))
  if (screens.length > 0) {
    lines.push('Bước tiếp - quét từng màn:')
    // Đường dẫn THẬT của scan-design.mjs: biến CLAUDE_PLUGIN_ROOT không có trong môi trường Bash.
    const scan = fileURLToPath(new URL('./scan-design.mjs', import.meta.url)).split(sep).join('/')
    for (const f of screens) lines.push(`  node "${scan}" "${join(to, f).split(sep).join('/')}" --out-auto`)
  } else lines.push('NHẮC: không có file .html nào - scan-design chỉ đọc HTML.')
  return { code: 0, lines }
}

/* ------------------------------------------------------------------ verify */

export function runVerify({ to }) {
  const sourcesPath = join(to, SOURCES_FILE)
  if (!existsSync(sourcesPath)) return { code: 1, lines: [`Chưa có ${sourcesPath} - chưa tải nguồn nào bằng lệnh import.`] }
  let book
  try {
    book = readBook(sourcesPath)
    if (!Array.isArray(book.sources)) throw new Error('thiếu mảng "sources"')
  } catch (err) {
    return { code: 1, lines: [`${sourcesPath} hỏng: ${err.message}`] }
  }
  /*
   * Sổ do v0.4.0 ghi còn nguyên link kèm khóa. NHẮC ở MỌI nhánh (khớp hay không khớp file), chỉ ra mục bằng
   * link đã bỏ khóa - không in lại khóa. Không tự sửa sổ: verify chỉ đọc.
   */
  const keyed = book.sources.filter((s) => hasLinkSecret(s?.source))
  const keyLines =
    keyed.length === 0
      ? []
      : [
          `NHẮC: sổ nguồn còn ${keyed.length} link có phần ?… / #… - chỗ đó có thể là khóa chia sẻ (sk=), mà link có`,
          '  khóa chia sẻ thì người ngoài tổ chức cũng mở được:',
          ...keyed.map((s) => `  ${cleanSource(s.source)} (phần ?… / #… không in ra)`),
          '  Gỡ: chạy lại import cho thiết kế đó (bản này tự bỏ phần ?… / #… và thay đúng mục cũ, không tạo mục',
          `  trùng), hoặc mở ${sourcesPath.split(sep).join('/')} và xoá từ dấu ? (hoặc #) tới hết link trong "source".`,
          '  Đã commit file này lên git thì đổi khóa chia sẻ của thiết kế: xoá file hay sửa commit sau không xoá',
          '  được lịch sử git.',
        ]
  const problems = []
  let total = 0
  for (const s of book.sources) {
    for (const f of s.files ?? []) {
      total += 1
      const rel = safeRel(f.path ?? '')
      if (!rel) {
        problems.push(`  đường dẫn không hợp lệ trong sổ: ${f.path}`)
        continue
      }
      const p = join(to, rel)
      if (!existsSync(p)) problems.push(`  mất: ${rel}`)
      else if (sha256(readFileSync(p)) !== f.sha256) problems.push(`  đã đổi so với lúc tải: ${rel}`)
    }
  }
  if (total === 0) return { code: 1, lines: [`${sourcesPath} không ghi file nào - không có gì để đối chiếu.`, ...keyLines] }
  if (problems.length > 0) {
    return {
      code: 1,
      lines: [
        `${problems.length}/${total} file không khớp sổ nguồn:`,
        ...problems,
        'Đổi là có chủ ý (đã tải bản thiết kế mới) thì chạy lại import cho nguồn đó.',
        ...keyLines,
      ],
    }
  }
  // Đếm theo TỪNG FILE: một nguồn có thể đối chiếu được một phần.
  const unverified = book.sources.flatMap((s) => (s.files ?? []).filter((f) => f.verified !== true))
  return {
    code: 0,
    lines: [
      `Khớp ${total} file từ ${book.sources.length} nguồn - nghĩa là chưa đổi so với lúc tải.`,
      ...(unverified.length > 0
        ? [`NHẮC: ${unverified.length}/${total} file lúc tải CHƯA đối chiếu mã băm với nguồn ("verified": false) - "khớp"`,
           '  chỉ nói file chưa đổi từ lúc tải, KHÔNG nói file đúng với thiết kế gốc.']
        : []),
      ...keyLines,
    ],
  }
}

/* ------------------------------------------------------- nguồn của một file */

/**
 * File thiết kế sắp được quét có nằm dưới một `sources.json` không, và sổ nói gì về nó.
 *
 * Vì sao: điều kiện của ngoại lệ 3.7 (đường link là thử nghiệm) - **không bao giờ tạo bảng đối
 * chiếu từ dữ liệu thiếu mà không báo**. `scan-design` gọi hàm này và ghi câu NHẮC vào CHÍNH bảng
 * sinh ra, để lời nhắc đi theo bảng chứ không chỉ trôi qua màn hình một lần.
 *
 * Trả về null khi không có sổ nào phía trên (file người dùng tự đặt - không có gì để đối chiếu),
 * hoặc { book, rel, problem } với problem = null khi file đã đối chiếu và chưa đổi.
 */
export function designProvenance(fileArg) {
  /*
   * Đường dẫn TUYỆT ĐỐI, và đi lên tới gốc ổ đĩa - không giới hạn số cấp. Kiểm độc lập M1 (lượt 2):
   * đường dẫn trần `A.html` cho dirname '.', vòng lặp dừng ngay; sổ xa hơn 8 cấp cũng bị bỏ qua - cả
   * hai ca bảng sinh ra KHÔNG có câu NHẮC trong khi file chưa đối chiếu.
   */
  const file = resolve(fileArg)
  let dir = dirname(file)
  for (;;) {
    const book = join(dir, SOURCES_FILE)
    if (existsSync(book)) {
      const rel = relative(dir, file).split(sep).join('/')
      let parsed
      try {
        parsed = readBook(book)
      } catch (err) {
        return { book, rel, problem: `sổ nguồn ${SOURCES_FILE} hỏng (${err.message}) - không biết file này đã đối chiếu chưa` }
      }
      /*
       * Có khoá `v` hoặc `sources` mà sai khuôn (thiếu `v`, `sources` không phải mảng): là sổ của gói đã HỎNG -
       * phải NHẮC, không được coi là file khác rồi đi tiếp (kiểm độc lập M1 toàn nhánh: xoá `v` khỏi sổ
       * là bảng mất câu NHẮC). Không có khoá `sources`: một `sources.json` khác của dự án - bỏ qua, đi tiếp lên.
       */
      const looksOurs = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && ('v' in parsed || 'sources' in parsed)
      if (looksOurs && (typeof parsed.v !== 'number' || !Array.isArray(parsed.sources))) {
        return { book, rel, problem: `sổ nguồn ${SOURCES_FILE} sai khuôn (thiếu "v" hoặc "sources" không phải mảng) - không biết file này đã đối chiếu chưa` }
      }
      if (!looksOurs) {
        const up = dirname(dir)
        if (up === dir) break
        dir = up
        continue
      }
      const entries = parsed.sources.flatMap((s) => (Array.isArray(s?.files) ? s.files : []))
      const rec = entries.find((f) => f && f.path === rel)
      if (!rec) return { book, rel, problem: `file không có trong sổ nguồn ${SOURCES_FILE} - không biết lấy từ đâu, đã đủ chưa` }
      if (sha256(readFileSync(file)) !== rec.sha256) {
        return { book, rel, problem: 'file đã ĐỔI so với lúc tải - có thể đã bị sửa hoặc ghi dở' }
      }
      if (rec.verified !== true) {
        return { book, rel, problem: 'file lúc tải CHƯA đối chiếu mã băm với nguồn - có thể thiếu hoặc cụt mà không ai biết' }
      }
      return { book, rel, problem: null }
    }
    const up = dirname(dir)
    if (up === dir) break
    dir = up
  }
  return null
}

/* ---------------------------------------------------------------------- CLI */

function main() {
  const { args, errors } = parseArgs(process.argv.slice(2))
  // Đọc thẳng argv: --exit-zero phải được tôn trọng cả ở nhánh lỗi đối số (cùng luật với scan-design).
  const exitZero = process.argv.includes('--exit-zero')
  const out = (s) => (exitZero ? console.log(s) : console.error(s))
  const bye = (code) => process.exit(exitZero ? 0 : code)
  if (args.help) {
    console.log(HELP)
    process.exit(0)
  }
  if (errors.length > 0 || !['import', 'verify'].includes(args.cmd)) {
    for (const e of errors) out(e)
    if (!['import', 'verify'].includes(args.cmd)) out(`Lệnh phải là import hoặc verify (nhận: ${args.cmd ?? 'không có'}).`)
    out(HELP)
    return bye(2)
  }
  const r = args.cmd === 'import' ? runImport(args) : runVerify(args)
  const print = r.code === 0 ? console.log : out
  for (const l of r.lines) print(l)
  return bye(r.code)
}

if (process.argv[1]?.endsWith('design-source.mjs')) main()
