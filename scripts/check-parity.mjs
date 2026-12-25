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
 * MÃ THOÁT: 0 khi bảng dùng được · 1 khi còn chỗ hở · 2 khi không đọc được file hay định dạng
 * (không mở được, sai hợp đồng, không có bảng nào). Nhiều file thì lấy mã nặng nhất.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, extname, basename, dirname } from 'node:path'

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

/** Số ký tự "có nghĩa" - gạch ngang, dấu chấm, khoảng trắng, dấu tick ĐỨNG RIÊNG (`x`, `×`, `✓`) không chứng minh điều
    gì. Chữ x TRONG một từ là chữ thật: bản cũ bỏ mọi chữ x/X, nên ô "Xuất" bị đếm còn 3 ký tự và dòng DONE bị báo "chỉ
    có một dấu gạch" (bài thi bug nội bộ 2026-12-24). */
const meaningful = (s) =>
  String(s ?? '')
    .replace(/(?<![\p{L}])[x×✓](?![\p{L}])/giu, '')
    .replace(/[-–—.·•\s]/g, '').length

function parseArgs(argv) {
  const files = []
  let allowTodo = false
  let quiet = false
  let exitZero = false
  let trace = null
  let traceStrict = false
  let allowMissing = false
  let requireReview = false
  let requireDone = false
  let allowDiff = false
  for (let n = 0; n < argv.length; n += 1) {
    const a = argv[n]
    if (a === '--allow-todo') allowTodo = true
    else if (a === '--allow-missing') allowMissing = true
    else if (a === '--require-review') requireReview = true
    else if (a === '--require-done') requireDone = true
    else if (a === '--allow-diff') allowDiff = true
    else if (a === '--quiet') quiet = true
    else if (a === '--exit-zero') exitZero = true
    else if (a === '--trace') {
      /* Thiếu đối số thì `argv[++n]` là undefined, và bản đầu vẫn chạy tiếp như thể có thư mục -
         rồi báo "khớp hai chiều". Một cờ thiếu đối số phải DỪNG, không được đoán. */
      trace = argv[++n]
      if (trace === undefined || trace.startsWith('--')) {
        console.log('--trace cần một thư mục code đi kèm, ví dụ: --trace src')
        failExit(2)
      }
    } else if (a === '--trace-strict') traceStrict = true
    else if (a === '--help' || a === '-h')
      return { help: true, files, allowTodo, allowMissing, quiet, exitZero, trace, traceStrict, requireReview, requireDone, allowDiff }
    else if (a.startsWith('--')) {
      // Cờ gõ sai KHÔNG được bỏ qua im lặng: hai công cụ anh em đã từ chối cờ lạ,
      // và hai script cùng gói mà hai chuẩn xử lý đối số chính là "hai bản lệch nhau".
      console.log(`Không biết cờ ${a}. Xem: node scripts/check-parity.mjs --help`)
      failExit(2)
    }
    else if (!a.startsWith('--')) files.push(a)
  }
  if (traceStrict && trace === null) {
    console.log('--trace-strict cần đi kèm --trace <thư mục code>.')
    failExit(2)
  }
  if (allowDiff && !requireDone) {
    console.log('--allow-diff chỉ có nghĩa khi đi kèm --require-done.')
    failExit(2)
  }
  return { files, allowTodo, allowMissing, quiet, exitZero, trace, traceStrict, requireReview, requireDone, allowDiff }
}

const HELP = `check-parity.mjs - kiểm bảng đối chiếu đã điền

  node scripts/check-parity.mjs <parity.md> [...] [--allow-todo] [--allow-missing]
                                [--quiet] [--exit-zero] [--trace <thư mục>] [--trace-strict]
                                [--require-review] [--require-done [--allow-diff]]

  --allow-todo   không coi dòng TODO là lỗi (dùng khi đang làm dở)
  --allow-missing  không coi dòng MISSING là lỗi. MẶC ĐỊNH MISSING LÀM ĐỎ: nó nghĩa là
                 code thiếu so với thiết kế và KHÔNG cố ý, tức việc phải sửa. Chỉ dùng
                 cờ này khi đang làm dở - đừng để nó trong CI.
  --quiet        không in dòng đếm, "Bảng dùng được" và dòng thành công. LỖI và NHẮC vẫn
                 in, sau tên file - NHẮC là thứ cố ý không được im (chế độ nhẹ, DONE chưa
                 ghi chạy kiểm, state chưa xem…).
  --exit-zero    luôn thoát 0 (kết quả vẫn in đủ). Dùng khi kết quả được chèn vào
                 một skill: mã thoát khác 0 có thể làm hỏng lượt gọi.
                 KHÔNG dùng trong CI - ở CI bạn CẦN nó đỏ.
  --trace <thư mục>   đối chiếu bảng với mã truy vết "@parity: <ID>" trong code.
                 LỖI khi code mang mã mà bảng không có dòng đó (ai đó xoá dòng khỏi
                 bảng, code vẫn trỏ vào). NHẮC khi dòng DONE không có mã nào trong code.
  --trace-strict nâng phần NHẮC ở trên thành LỖI. Dùng khi dự án đã quyết gắn mã cho
                 mọi dòng - trước đó thì nó chỉ phạt người chưa kịp gắn.
  --require-review  LỖI khi bảng chưa có người duyệt (dòng | Người duyệt | <tên> - <ngày> |
                 trong bảng thông tin). Đây là điều kiện vào Pha 2 (skill convert).
  --require-done LỖI khi còn dòng không phải DONE, hoặc có dòng DONE mà bảng thông tin
                 chưa ghi | Chạy kiểm | <lệnh> · <kết quả> · <tên> - <ngày> |. Dùng khi cổng
                 phải nghĩa là MÀN XONG, không chỉ "bảng không có lỗ". KHÔNG kiểm state đã
                 xem tận mắt hay người duyệt - hai thứ đó chỉ được NHẮC.
  --allow-diff   đi kèm --require-done: tính cả dòng DIFF là xong. DIFF là lệch do NGƯỜI
                 DỰNG tự đánh, nên mặc định nó KHÔNG qua cổng - bật cờ này là dự án nhận
                 rằng mọi dòng DIFF ở Danh sách lệch đã có người quyết.

  Dòng | Quy trình | đủ | hoặc | Quy trình | nhẹ - <lý do> | trong bảng thông tin: "nhẹ" là
  người duyệt bảng chọn bỏ Pha 3 (vai khác chấm) cho một màn nhỏ - luôn in NHẮC, kể cả
  --quiet. Ghi chữ khác "đủ" / "nhẹ", hay hai dòng, là LỖI. Không có dòng = đủ.

  MÃ THOÁT: 0 bảng dùng được · 1 còn chỗ hở · 2 không đọc được file hay định dạng.`

/**
 * Một bước của bộ nhận khối code theo CommonMark. `state` là null (ngoài khối) hoặc `{ ch, len }`
 * (đang trong khối mở bằng `len` ký tự `ch`). Trả `{ state, skip }` - `skip` = dòng này thuộc khối
 * code (kể cả dòng mở / đóng), không được đọc như nội dung.
 *
 * Luật: mở bằng ≥ 3 backtick hoặc ≥ 3 dấu ngã, thụt ≤ 3 dấu cách; dòng mở bằng backtick mà phần sau
 * còn backtick thì KHÔNG phải fence (```` ```npm test``` ```` là code nội dòng); đóng bằng CÙNG ký tự,
 * độ dài ≥ dòng mở, không có gì phía sau.
 *
 * Hook `parity-reminder.mjs` giữ một bản chép Y HỆT hàm này (hook không được import - lỗi lúc import
 * không `try` nào bắt được); có bài kiểm đòi hai bản giống nhau, để script và hook đếm như nhau.
 */
export function fenceStep(state, line) {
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

/**
 * Một bước của bộ nhận khối chú thích HTML theo CommonMark (khối HTML loại 2): mở khi `<!--` ĐỨNG ĐẦU
 * dòng (thụt ≤ 3 dấu cách), đóng ở dòng có `-->`. `<!--` nằm giữa dòng là chú thích NỘI DÒNG - dòng
 * đó vẫn là nội dung (một ô bảng có ghi chú vẫn hiện ra). Trả `{ open, skip }`. Hook giữ bản chép Y HỆT.
 */
export function commentStep(open, line) {
  if (!open && !/^ {0,3}<!--/.test(line)) return { open: false, skip: false }
  return { open: !line.includes('-->'), skip: true }
}

/**
 * Gỡ tối đa `limit` tầng dấu trích dẫn `>` ở đầu dòng; trả `{ text, depth }` (depth = số tầng đã gỡ).
 * GFM vẫn hiện một bảng nằm trong trích dẫn là bảng; bản v0.3.0 bỏ qua nó, nên dòng TODO trong đó không
 * được đếm. Người gọi đặt `limit` bằng tầng của khối code / `<!--` đang mở: khối mở ở NGOÀI trích dẫn thì
 * `> ```` bên trong là nội dung của khối, không phải dấu đóng (như v0.3.0 đọc); khối mở TRONG trích dẫn
 * thì đóng khi trích dẫn hết (CommonMark: khối con đóng theo khối chứa) - bản đầu của v0.3.1 gỡ `>` ở mọi
 * dòng, và một `> ```` không đóng nuốt mọi dòng TODO phía sau (người kiểm độc lập chỉ ra).
 * Hook giữ bản chép Y HỆT.
 */
export function quoteStep(line, limit = Infinity) {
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

/**
 * Bộ duyệt dòng DÙNG CHUNG: gỡ trích dẫn (quoteStep), rồi nhận khối code (fenceStep), rồi khối `<!-- -->`
 * (commentStep) - đúng thứ tự đó, giữ độ sâu trích dẫn của khối đang mở. `step(raw, lineNo)` trả `{ line, skip }`:
 * `line` là dòng đã gỡ `>`; `skip` là 'fence' / 'comment' khi dòng thuộc khối (ví dụ, không phải nội dung), null khi
 * không. `fenceOpenedAt` / `commentOpenedAt`: số dòng nơi khối đang mở bắt đầu, -1 khi không có khối nào mở - còn
 * khác -1 sau dòng cuối nghĩa là khối không đóng.
 *
 * Ba bên dùng: bảng dòng (parseParity), dòng thông tin (readInfoRow) và hook. Trước đây mỗi bên tự ghép ba bước, và
 * bộ đọc dòng thông tin nhận khối code TRƯỚC khi gỡ `>`: chữ ký nằm trong ví dụ `> ```` được tính là chữ ký (bài thi
 * bug nội bộ 2026-12-24). Hook giữ bản chép Y HỆT; có bài kiểm đòi hai bản giống nhau.
 */
export function blockWalker() {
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

/**
 * Tách văn bản thành dòng như GitHub đọc: bỏ BOM ở đầu, nhận cả CRLF, LF và CR đơn. Bản trước tách theo `\r?\n`: file CR
 * đơn (Mac cũ) thành một dòng, và BOM đứng trước `<!--` ở dòng 1 làm chú thích không được nhận. Hook giữ bản chép Y HỆT.
 */
export function splitLines(text) {
  return text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
}

/**
 * Chữ trong một ô, như người đọc thấy: NFC, bỏ ký tự định dạng vô hình (\p{Cf}: ZWSP, gạch mềm, word joiner, BOM, dấu
 * hướng chữ…), đọc dấu thoát Markdown `\(` như `(`. Không chuẩn hoá thì "(chưa duyệt)" gõ dạng NFD (máy Mac), có ZWSP
 * chen trước, hay viết `\(chưa duyệt)` đều được đọc là ĐÃ duyệt (lượt tấn công 2026-12-24). Hook giữ bản chép Y HỆT.
 */
export function cleanCell(text) {
  return text
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .trim()
}

/**
 * Ô của một dòng bảng MỞ BẰNG `|`. `\|` là gạch đứng trong ô, không phải ranh giới ô. `|` cuối dòng không bắt buộc
 * (GFM): thiếu nó thì bản trước `slice(1, -1)` vứt mất ô cuối - hàng tiêu đề mất cột "Trạng thái", cả bảng bị bỏ qua
 * im lặng, dòng TODO không ai đếm (bài thi bug nội bộ 2026-12-24). Mỗi ô qua cleanCell. Hook giữ bản chép Y HỆT.
 */
export function splitCells(line) {
  let t = line.trim()
  if (!t.endsWith('|') || t.endsWith('\\|')) t += ' |'
  return t
    .replaceAll('\\|', '\u0000')
    .split('|')
    .slice(1, -1)
    .map((c) => cleanCell(c.replaceAll('\u0000', '|')))
}

/** Tách các dòng bảng dạng | M1 | ... | TRANGTHAI | */
export function parseParity(text) {
  const rows = []
  const issues = []
  const lines = splitLines(text)

  let inDiffSection = false
  /* Chỉ đọc bảng mà HÀNG TIÊU ĐỀ có cột "Trạng thái". Tài liệu khuyên ghi thêm một bảng "dòng đã
     xoá khỏi bảng và vì sao"; không phân biệt thì script đọc cột cuối của bảng đó thành trạng thái
     và báo lỗi oan - làm đúng tài liệu lại bị script chặn là cách nhanh nhất để người ta bỏ script. */
  let inParityTable = false
  let statusCol = -1
  let behaviourCol = -1
  const diffMentions = new Set()
  const badIds = []
  const strayRows = []
  const checklist = { total: 0, ticked: 0 }
  const fencedRows = []
  const walk = blockWalker()

  for (let i = 0; i < lines.length; i += 1) {
    /* Trích dẫn, khối code, `<!-- -->`: bộ duyệt dòng dùng chung (blockWalker). */
    const b = walk.step(lines[i], i + 1)
    let line = b.line

    /* Nội dung khối code là VÍ DỤ, không phải bảng: một dòng `## Danh sách lệch` hay một dòng bảng
       trong khối ví dụ từng đổi trạng thái mục của bộ đọc. Nhận khối theo đúng luật CommonMark
       (fenceStep) - bản đầu bật / tắt ở MỌI dòng bắt đầu bằng ``` hay ~~~, nên một `~~~` nằm trong
       khối ``` làm lệch nhịp và giấu dòng TODO phía sau (người kiểm độc lập chỉ ra). */
    if (b.skip === 'fence') {
      /* Dòng giống dòng bảng (mã + ô trạng thái) nằm trong khối code: không đếm - nhưng NÓI RA. */
      if (walk.fenceOpenedAt !== -1 && /^\s*\|?\s*[A-Za-z]+-?\d+\s*\|/.test(line) && STATUSES.some((s) => line.includes(s))) {
        fencedRows.push(i + 1)
      }
      inParityTable = false
      continue
    }
    /* Khối chú thích HTML: chỉ khi `<!--` ĐỨNG ĐẦU DÒNG (commentStep, theo CommonMark). Bản trước bỏ
       mọi dòng có `<!--` ở bất kỳ đâu - một chú thích nội dòng trong một ô, hay `<!--` trong mô tả
       HTML của bản thiết kế, làm cả dòng TODO biến mất (người kiểm so với bản cũ chỉ ra). */
    if (b.skip === 'comment') {
      if (/^\s*\|?\s*[A-Za-z]+-?\d+\s*\|/.test(line) && STATUSES.some((s) => line.includes(s))) fencedRows.push(i + 1)
      continue
    }

    if (/^#{1,6}\s/.test(line)) {
      /* Mục Danh sách lệch là tiêu đề BẮT ĐẦU bằng chữ đó (cho phép in đậm, đánh số, hay một tiền tố có
         dấu hai chấm như "Phụ lục: ") - không phải tiêu đề nào có nhắc tới nó, như "## (b) Nút - lệch
         thì ghi vào Danh sách lệch", mà bảng dòng dưới đó bị bỏ qua. */
      const heading = line.replace(/[*_`]/g, '')
      inDiffSection = /^#{1,6}\s+(?:[^:#]{0,40}:\s*)?(?:\d+[.)]\s*)?danh\s*s[áa]ch\s*l[eệ]ch/i.test(heading)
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

    /* GFM cho dòng bảng bỏ `|` ở đầu: `M9 | x | … | TODO |` vẫn hiện là một dòng của bảng. */
    if (!line.trim().startsWith('|') && /^\s*[A-Za-z]+-?\d+\s*\|/.test(line)) line = '| ' + line.trim()
    if (!line.trim().startsWith('|')) continue
    /* splitCells: `\|` là gạch đứng trong ô, `|` cuối dòng không bắt buộc, ô đã chuẩn hoá - như hook đọc. */
    const cells = splitCells(line)
    if (cells.length < 2) continue
    if (/^-{2,}$/.test(cells[0].replace(/[: ]/g, '-'))) continue // dòng kẻ

    /*
     * ĐỌC CỘT THEO TÊN, KHÔNG THEO VỊ TRÍ.
     *
     * Bản trước chỉ nhận một bảng khi ô CUỐI của hàng tiêu đề là "Trạng thái", rồi lấy ô cuối làm
     * trạng thái và ô áp chót làm hành vi. Thêm một cột "Ghi chú" vào cuối thì cả bảng bị bỏ qua -
     * trong khi hook `parity-reminder.mjs` đọc theo TÊN và vẫn đếm bảng đó. Hai bên đọc cùng một
     * file mà hiểu khác nhau: đúng lớp lỗi mà `readContractLine` dùng chung sinh ra để chặn. Tài
     * liệu thì đã biết ("thêm cột vào cuối thì script đọc nhầm và hỏng trong im lặng") mà không ai
     * chặn. Một người dùng thử độc lập chỉ ra.
     *
     * Hàng tiêu đề KHÔNG bắt đầu bằng một mã dòng - nếu không, một dòng dữ liệu có ô "Trạng thái"
     * ở cột Mục sẽ bị đọc nhầm thành tiêu đề.
     */
    /* Tên cột phải BẮT ĐẦU bằng "Trạng thái", và hàng có một ô là giá trị trạng thái (TODO, DONE…) là dòng dữ liệu,
       không phải tiêu đề. Bản cũ nhận mọi ô CHỨA chữ "trạng thái": dòng `M1b` (mã sai khuôn) có ô "…sang trạng thái
       SUBMITTED" bị nuốt thành hàng tiêu đề, các dòng sau đọc lệch cột - bài thi bug nội bộ 2026-12-24. */
    const isStatusHeader = (c) => /^tr[aạ]ng\s*th[aá]i/i.test(c.replace(/[*_`]/g, '').normalize('NFC').trim())
    if (!/^[A-Za-z]+-?\d+$/.test(cells[0]) && !cells.some((c) => STATUSES.includes(c.replace(/[*_`]/g, '').toUpperCase()))) {
      const s = cells.findIndex(isStatusHeader)
      if (cells.filter(isStatusHeader).length > 1) {
        issues.push({
          level: 'error',
          id: '(tiêu đề)',
          line: i + 1,
          message: 'bảng có HAI cột tên "Trạng thái…" - không biết cột nào là trạng thái; đổi tên một cột',
        })
      }
      if (s >= 0) {
        inParityTable = true
        statusCol = s
        const b = cells.findIndex((c) => /h[aà]nh\s*vi/i.test(c))
        behaviourCol = b >= 0 ? b : s - 1
        continue // hàng tiêu đề
      }
    }

    const id = cells[0]
    /* Chấp nhận cả `M12` (bảng do script sinh) lẫn `BEH-12` (dự án tự đặt mã). Mã truy vết trong
       code phải khớp mã ở cột này, không phải một không gian mã thứ hai - hai không gian mã thì
       phải có bảng ánh xạ, và bảng ánh xạ là chỗ sinh lỗi. */
    if (!/^[A-Za-z]+-?\d+$/.test(id)) {
      /*
       * Ngoài bảng dòng thì bỏ qua là đúng (bảng phụ, Danh sách lệch có hàng tiêu đề riêng).
       * Nhưng TRONG bảng dòng, một dòng có cột Trạng thái mà mã sai khuôn thì trước đây bị bỏ qua
       * IM LẶNG: không đếm, không báo - trong khi hook đếm nó. Một người dùng thử chèn `M4b` giữa
       * M4 và M5 (cách rất tự nhiên để thêm một dòng bộ dò sót) và bảng 34 dòng thành 33 dòng
       * trong mắt script. Dòng bị nuốt là dòng không ai canh nữa.
       */
      if (inParityTable && !inDiffSection) badIds.push({ id, line: i + 1 })
      continue
    }
    if (!inParityTable && !inDiffSection) {
      /* Dòng mang mã dòng VÀ một ô trạng thái, mà không thuộc bảng nào có cột "Trạng thái": bị bỏ qua
         thì cổng xanh trên một dòng TODO / MISSING không ai đếm. Hai cách thường gặp: một dòng trống
         giữa bảng (Markdown cắt bảng ở đó), hoặc bảng thứ hai đặt tên cột là "Status". */
      if (cells.some((c) => STATUSES.includes(c.toUpperCase()))) strayRows.push({ id, line: i + 1 })
      continue
    }

    if (inDiffSection) {
      diffMentions.add(id)
      /* Bảng có cột "Trạng thái" nằm DƯỚI mục Danh sách lệch vẫn là bảng dòng: dòng TODO / MISSING trong
         đó phải được đếm. Bản trước coi mọi dòng ở mục đó là "mục lệch" - không đếm, không báo - trong
         khi hook vẫn đếm (người kiểm độc lập chỉ ra). */
      if (!inParityTable) continue
      /* Chỉ khi ô trạng thái là một trong năm giá trị và mã chưa có ở bảng chính - bảng lệch có cột
         "Trạng thái" ghi chữ tự do ("chờ khách") vẫn chỉ là mục lệch, không thành lỗi oan. */
      const st = (cells[statusCol] || '').toUpperCase()
      if (!STATUSES.includes(st) || rows.some((r) => r.id === id)) continue
    }

    const status = (cells[statusCol] || '').toUpperCase()
    const behaviour = behaviourCol >= 0 ? cells[behaviourCol] || '' : ''
    rows.push({ id, status, behaviour, line: i + 1, cells })
  }

  /* Mã dòng sai khuôn trong bảng dòng: LỖI, không bỏ qua im lặng. Gợi ý số tiếp theo, vì cách sửa
     đúng là đánh số tiếp chứ không phải chèn hậu tố - mã truy vết `@parity` trong code cũng phải
     khớp đúng khuôn này. */
  if (badIds.length > 0) {
    const nums = rows.map((r) => Number((r.id.match(/(\d+)$/) || [])[1])).filter((n) => !Number.isNaN(n))
    let next = nums.length ? Math.max(...nums) : 0
    for (const b of badIds) {
      next += 1
      const shown = b.id || '(trống)'
      issues.push({
        level: 'error',
        id: shown,
        line: b.line,
        message:
          `mã dòng "${shown}" không đúng khuôn M<số> hoặc BEH-<số> - dòng này KHÔNG được đếm. ` +
          `Thêm dòng mới thì đánh số tiếp (ví dụ M${next}), đừng chèn hậu tố kiểu M4b.`,
      })
    }
  }
  /* Khối code / chú thích HTML mở mà không đóng tới hết file: mọi dòng sau nó không được đọc. Đúng
     CommonMark, nhưng im lặng thì một dòng gạch `~~~~` hay một ``` quên đóng giấu cả nửa bảng. */
  if (walk.fenceOpenedAt !== -1) {
    issues.push({
      level: 'error',
      id: '(khối code)',
      line: walk.fenceOpenedAt,
      message: 'khối code mở ở đây mà không đóng tới hết file - mọi dòng sau nó KHÔNG được đọc',
    })
  }
  if (walk.commentOpenedAt !== -1) {
    issues.push({
      level: 'error',
      id: '(chú thích)',
      line: walk.commentOpenedAt,
      message: 'khối <!-- mở ở đây mà không có --> tới hết file - mọi dòng sau nó KHÔNG được đọc',
    })
  }
  for (const r of strayRows) {
    issues.push({
      level: 'error',
      id: r.id,
      line: r.line,
      message:
        'dòng có mã và trạng thái nhưng không thuộc bảng nào có cột "Trạng thái" - dòng này KHÔNG được ' +
        'đếm. Thường do một dòng trống giữa bảng, hoặc bảng đặt tên cột khác "Trạng thái".',
    })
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

  return { rows, issues, todo, missing, counts, checklist, contract: readContractLine(text), reviewer: readReviewer(text), reviewerCount: countReviewers(text), testRun: readTestRun(text), testRunCount: countTestRuns(text), process: readProcess(text), processCount: countProcessRows(text), infoUnreadable: unreadableInfoRows(text), infoRepeated: repeatedInfoLabels(text), diffMentions: [...diffMentions], fencedRows }
}

/* ------------------------------------------------------------------ hợp đồng file */

export const CONTRACT = 'parity-table v1'

/**
 * Đọc dòng khai hợp đồng ra khỏi một bảng. Trả về chuỗi đã khai, hoặc null khi không có.
 *
 * MỘT cách đọc duy nhất, và cả hai bên đọc phải dùng đúng nó. Bản v0.3.0 đầu có hai cách khác
 * nhau - script tách ô rồi so chuỗi con, hook dùng một regex neo đầu dòng - nên
 * `| **Hợp đồng** | parity-table v9 |` (một cách viết hoàn toàn bình thường) làm script DỪNG
 * đúng như thiết kế, còn hook vẫn đọc bảng đó bằng luật v1. Hai bộ phân tích cho cùng một định
 * dạng là hai bản sẽ lệch, và lệch lúc nào cũng không có gì báo.
 *
 * Hook KHÔNG import hàm này (lỗi lúc import thì không `try` nào bắt được, mà hook phải không bao
 * giờ chết) - nó giữ một bản chép y hệt, và có bài kiểm chạy CẢ HAI trên cùng bộ ca rồi đòi hai
 * bên cho ra cùng một giá trị.
 *
 * Tự chứa (không gọi splitLines / splitCells) vì bài kiểm chạy riêng bản chép trong hook. Cùng luật với chúng: bỏ BOM, nhận
 * CR đơn, `|` cuối dòng không bắt buộc - bản trước đọc `| Hợp đồng | parity-table v9` (thiếu `|` cuối) thành "không
 * khai" rồi đọc bảng v9 bằng luật v1 (bài thi bug nội bộ 2026-12-24).
 */
export function readContractLine(text) {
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

/**
 * Giá trị coi là "chưa ai duyệt" ở dòng `| Người duyệt | … |`: trống, gạch, TODO, hoặc BẮT ĐẦU bằng
 * "chưa" / "(chưa" - kể cả khi kèm lời dặn phía sau, như mẫu bảng ghi
 * "(chưa duyệt) - ghi <tên> - <ngày> khi đã duyệt". Bản đầu so khớp TUYỆT ĐỐI, nên đúng câu
 * trong mẫu bị đọc thành "đã duyệt" - lộ ra lúc soát lại bản vừa viết.
 */
export const NOT_REVIEWED = /^(?:\(?\s*ch[uư]a(?![\p{L}]).*|-+|—|todo|)$/iu

/**
 * Đọc dòng `| Người duyệt | <tên> - <ngày> |` trong bảng thông tin. Trả về chuỗi đã gỡ `*_\``, hoặc
 * null nếu không có dòng đó.
 *
 * VÌ SAO CÓ: skill `convert` chỉ cho dựng khi bảng "đã được người duyệt", nhưng trước đây không
 * công cụ, mẫu hay hợp đồng nào định nghĩa chỗ ghi việc duyệt - một người dùng thử độc lập bị chặn
 * ở `convert`, phải TỰ ĐẶT RA một dòng cho nó đi qua. Người khác sẽ đặt khác, model khác sẽ chấm
 * khác. Điều kiện vào một bước phải là thứ một script kiểm được, không phải thứ model phải đoán.
 */
export function readReviewer(text) {
  return readInfoRow(text, REVIEWER_LABEL)
}

/** Số dòng `| Người duyệt |` trong bảng thông tin. Bộ đọc lấy dòng ĐẦU, nên hai dòng là một chữ ký có thể đến từ chỗ
    khác (một bảng mẫu chép vào trích dẫn) đứng trên dòng "(chưa duyệt)" thật - hai dòng thì không tính là đã duyệt. */
export function countReviewers(text) {
  return readInfoRow(text, REVIEWER_LABEL, true).length
}

/**
 * Đọc dòng `| Chạy kiểm | <lệnh> · <kết quả> · <tên> - <ngày> |` trong bảng thông tin.
 *
 * VÌ SAO CÓ: trước đây bằng chứng DUY NHẤT rằng một dòng đã được chạy kiểm là chữ DONE. Một người
 * dùng thử làm đúng lời `convert` dặn - chạy bộ kiểm, 48/48 xanh, đổi 13 dòng sang DONE - rồi lệnh
 * kế tiếp (`review`, không chạy lại được bộ kiểm) hạ cả 13 dòng xuống TODO và ghi "chưa từng chạy
 * kiểm". Không có chỗ ghi thì không ai phân biệt được "đã chạy" với "tự khai" - kể cả công cụ.
 * Trường tự khai vẫn có thể sai; nhưng nó ghi lệnh và ngày, nên người đọc kiểm lại được, và cổng
 * `--require-done` không còn tin chữ DONE trần.
 */
export function readTestRun(text) {
  return readInfoRow(text, TEST_RUN_LABEL)
}

const REVIEWER_LABEL = /^ng[uư][oờ]i\s*duy[eệ]t$/i
const TEST_RUN_LABEL = /^ch[aạ]y\s*ki[eể]m$/i
/* "Quy trình" hay "Qui trình" - cả hai cách viết đều dùng; bỏ qua một cách là im lặng đọc "đủ". Dấu hai chấm cuối nhãn
   được bộ đọc bỏ trước khi so (áp cho mọi nhãn). */
const PROCESS_LABEL = /^qu[yi]\s*tr[iì]nh$/i
/* Ba dòng thông tin script đọc, kèm tên hiện trong câu LỖI. */
const INFO_LABELS = [
  ['Người duyệt', REVIEWER_LABEL],
  ['Chạy kiểm', TEST_RUN_LABEL],
  ['Quy trình', PROCESS_LABEL],
]

/**
 * Đọc dòng `| Quy trình | đủ |` hoặc `| Quy trình | nhẹ - <lý do> |` trong bảng thông tin.
 *
 * VÌ SAO CÓ (v0.4): quy trình đủ tốn ~7-8 lần token so với dựng thẳng, phần lớn ở Pha 3 (vai khác chấm), mà trên màn nhỏ
 * benchmark không thấy nó bắt thêm bẫy nào. Chế độ nhẹ bỏ Pha 3. Quyết định bỏ một lớp soát phải nằm ở chỗ NGƯỜI DUYỆT
 * ký - chính bảng này - chứ không nằm trong lời nhắn của agent: agent tự chọn bớt bước soát của mình là đúng kiểu tự
 * chấm bài mà gói sinh ra để chặn. Xem docs/decisions/0006-che-do-nhe.md.
 */
export function readProcess(text) {
  return readInfoRow(text, PROCESS_LABEL)
}

/** Số dòng `| Quy trình |` trong bảng thông tin - hai dòng thì không biết dòng nào là thật. */
export function countProcessRows(text) {
  return readInfoRow(text, PROCESS_LABEL, true).length
}

/**
 * Dòng ở phần đầu file mang nhãn của bảng thông tin (Người duyệt, Chạy kiểm, Quy trình) mà script KHÔNG đọc được:
 * không mở bằng `|` (`reason: 'pipe'`), hoặc không đúng hai ô (`reason: 'cells'`). Trả `[{ name, line, text, reason }]`
 * theo thứ tự dòng.
 *
 * Người ghi tưởng đã khai - đã duyệt, đã chạy kiểm, chọn nhẹ - mà script không thấy. Bỏ qua im lặng thì `nhẹ` bị đọc
 * "đủ" và người đọc với script hiểu bảng khác nhau; đọc lỏng thì lại mở đường cho chữ ký giả (xem readInfoRow). Nên:
 * LỖI, kèm cách sửa.
 */
export function unreadableInfoRows(text) {
  const out = []
  for (const [name, label] of INFO_LABELS) {
    const bad = []
    readInfoRow(text, label, true, bad)
    for (const b of bad) out.push({ name, ...b })
  }
  return out.sort((a, b) => a.line - b.line)
}

/**
 * Chế độ quy trình từ giá trị ô: 'du' | 'nhe', hoặc null khi ô ghi một chữ khác. Chữ ĐẦU TIÊN quyết định, phần sau là
 * lý do. Không có dòng, hay ô trống / chưa điền → 'du': thiếu khai thì đi đường soát nhiều hơn, không bao giờ ít hơn.
 * Chữ lạ ("light", "nhanh") → null → LỖI: người ghi rõ ràng muốn một chế độ, và đoán thay họ theo hướng nào cũng sai.
 */
export function processMode(value) {
  if (value === null || value === undefined) return 'du'
  const v = value.normalize('NFC').trim()
  if (!isFilled(v)) return 'du'
  const word = v.split(/[\s\-–(:,.;]+/)[0].toLowerCase()
  if (word === 'đủ' || word === 'du') return 'du'
  if (word === 'nhẹ' || word === 'nhe') return 'nhe'
  return null
}

/** Số dòng `| Chạy kiểm |` trong bảng thông tin. Hai dòng thì không biết dòng nào là thật - bản v0.3.0
    lặng lẽ lấy dòng đầu, nên một dòng cũ xanh đứng trên che một dòng mới đỏ. */
export function countTestRuns(text) {
  return readInfoRow(text, TEST_RUN_LABEL, true).length
}

/** Nhãn: ô đã chuẩn hoá (cleanCell), bỏ định dạng, bỏ dấu hai chấm cuối (cả dấu toàn góc) - `| Chạy kiểm: | … |` là
    cùng một dòng. */
const infoLabel = (cell) => cleanCell(cell).replace(/[*_`]/g, '').trim().replace(/\s*[:：]$/, '')

/**
 * Chỉ số dòng nơi phần ĐẦU file hết: dòng `##` đầu tiên không nằm trong khối code / `<!-- -->` (duyệt bằng blockWalker).
 * Bộ đọc dòng thông tin và phép đếm nhãn trên chữ thô dùng CHUNG ranh giới này - lệch nhau thì một dòng đọc được mà
 * không bị đếm.
 */
function infoAreaEnd(lines) {
  const walk = blockWalker()
  for (let i = 0; i < lines.length; i += 1) {
    if (walk.step(lines[i], i + 1).skip) continue
    if (/^##\s/.test(lines[i])) return i
  }
  return lines.length
}

/** Nhãn đếm trên chữ thô: ba dòng thông tin và dòng khai hợp đồng. */
const RAW_LABELS = [
  ['Người duyệt', 'ng[uư][oờ]i\\s*duy[eệ]t'],
  ['Chạy kiểm', 'ch[aạ]y\\s*ki[eể]m'],
  ['Quy trình', 'qu[yi]\\s*tr[iì]nh'],
  ['Hợp đồng', 'h[oợ]p\\s*đ[oồ]ng'],
]

/** Chữ thô của một dòng, chỉ gỡ những thứ làm một nhãn trông khác đi: thực thể HTML, thẻ HTML, định dạng, NFC, ký tự
    vô hình. KHÔNG gỡ chú thích, khối code, trích dẫn - phép đếm cố ý nhìn cả vào đó. */
function rawLabelText(line) {
  const code = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '')
  return line
    .replace(/&#(\d+);/g, (_, n) => code(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => code(parseInt(n, 16)))
    .replace(/&nbsp;/gi, ' ')
    /* Chỉ thẻ thật (`<b>`, `</span>`): `<!-- … -->` không phải thẻ - gỡ nó là gỡ mất chính chỗ cần đếm. */
    .replace(/<\/?[A-Za-z][^>]*>/g, '')
    .replace(/[*_`~]/g, '')
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '')
}

/**
 * Nhãn Người duyệt / Chạy kiểm / Quy trình / Hợp đồng đứng trước một dấu `|` quá MỘT lần ở phần đầu file, đếm trên chữ
 * THÔ: `[{ name, lines }]` (một số dòng cho mỗi lần gặp).
 *
 * Vì sao: một chữ ký giấu ở chỗ script không biết là ẩn - khối HTML (`<details>`, `<div>`), chú thích mở giữa dòng, alt
 * của ảnh, định nghĩa liên kết - thì bộ đọc dòng thông tin đọc nó như dòng thật, còn GitHub giấu nó đi (lượt tấn công
 * độc lập 2026-12-24). Dựng lại cả bộ hiển thị Markdown để biết chỗ nào ẩn là việc đã thử và hỏng nhiều lần. Nhưng bảng
 * do `scan` sinh luôn có dòng thật của mỗi nhãn, nên bản giấu thành lần thứ HAI trên chữ thô - LỖI, dù không biết lần nào
 * là bản giấu. Đỏ oan: một dòng cũ để lại trong chú thích cũng bị đếm; chuyển nó xuống dưới mục `##` đầu tiên.
 */
export function repeatedInfoLabels(text) {
  const lines = splitLines(text)
  const end = infoAreaEnd(lines)
  const out = []
  for (const [name, src] of RAW_LABELS) {
    const re = new RegExp(`(?<![\\p{L}\\p{M}])(?:${src})\\s*[:：]?\\s*\\|`, 'giu')
    const at = []
    for (let i = 0; i < end; i += 1) for (const _ of rawLabelText(lines[i]).matchAll(re)) at.push(i + 1)
    if (at.length > 1) out.push({ name, lines: at })
  }
  return out
}

/**
 * Dòng hai ô trong BẢNG THÔNG TIN có nhãn khớp `label`; trả về ô thứ hai đã gỡ `*_\``, hoặc null.
 * `all`: trả mọi giá trị. `malformed`: mảng nhận `{ line, text, reason }` của dòng mang nhãn mà không đọc được.
 *
 * LUẬT ĐỌC - CHẶT, MỘT LUẬT CHO CẢ BA NHÃN:
 *   - Chỉ phần ĐẦU file, trước mục `##` đầu tiên. Bản đầu đọc ở bất cứ đâu, cả trong Danh sách lệch.
 *   - Duyệt dòng bằng blockWalker - CÙNG bộ duyệt với bảng dòng: gỡ `>` trước (bảng thông tin trong trích dẫn đọc như
 *     bảng thường, docs/interop.md), rồi bỏ khối code và `<!-- -->`. Bỏ thêm `<pre>` và khối thụt từ 4 dấu cách: đó
 *     là ví dụ. Bỏ qua ở đây là đúng chiều an toàn cho cả ba nhãn: thiếu chữ ký / dấu chạy kiểm thì cổng đỏ, thiếu
 *     Quy trình thì đọc "đủ" (soát nhiều hơn). Riêng `<pre>` KHÔNG bỏ ở bảng dòng - ở đó bỏ là im lặng trên dòng TODO.
 *   - Chỉ dòng MỞ BẰNG `|` (sau khi gỡ `>`) là dòng thông tin, có hay không có hàng `---` (như v0.3.1): dòng đó hiện
 *     ra đúng chữ script đọc. Dòng mang nhãn mà không mở bằng `|` - gạch đầu dòng, câu văn, bảng GFM bỏ `|` đầu - là
 *     LỖI (malformed, reason 'pipe'), không đọc lỏng, không bỏ qua im lặng.
 *
 * Vì sao chặt: ba lượt vá đọc lỏng (v0.4) lượt nào cũng mở một đường xanh giả mới - câu văn "Người duyệt | ghi tên khi
 * duyệt xong" thành chữ ký; cờ "đang trong bảng" nhận `* Người duyệt | …` và `> Người duyệt | …` ngay dưới bảng; khối
 * code trong trích dẫn không được nhận vì bộ đọc nhận khối trước khi gỡ `>`. Bảng GFM bỏ `|` đầu thì LỖI oan - người
 * ta sửa cái đỏ oan, không ai sửa cái xanh giả.
 */
function readInfoRow(text, label, all = false, malformed = null) {
  const found = []
  const walk = blockWalker()
  let pre = false
  const lines = splitLines(text)
  const end = infoAreaEnd(lines)
  for (let i = 0; i < end; i += 1) {
    const raw = lines[i]
    const b = walk.step(raw, i + 1)
    if (b.skip) continue
    /* Khối `<pre>` là ví dụ (lượt kiểm 2 v0.4). */
    if (pre || /^\s*<pre[\s>]/i.test(b.line)) {
      pre = !/<\/pre>/i.test(b.line)
      continue
    }
    if (/^( {4}|\t)/.test(b.line)) continue
    const line = b.line.trim()
    if (!line.startsWith('|')) {
      /* Không đọc. Nhưng ô đầu (bỏ dấu gạch đầu dòng / số thứ tự) là đúng nhãn và có gạch đứng thật phía sau: người
         viết muốn khai dòng này - báo LỖI, không im. */
      const body = line.replace(/^(?:[-*+]|\d+[.)])\s+/, '')
      const parts = body.replaceAll('\\|', '\u0000').split('|')
      const head = body.startsWith('|') ? splitCells(body)[0] : parts.length > 1 ? parts[0].replaceAll('\u0000', '|') : null
      if (head !== null && head !== undefined && label.test(infoLabel(head))) {
        malformed?.push({ line: i + 1, text: raw.trim(), reason: 'pipe' })
      }
      continue
    }
    const cells = splitCells(line)
    if (!label.test(infoLabel(cells[0] ?? ''))) continue
    if (cells.length !== 2) {
      malformed?.push({ line: i + 1, text: raw.trim(), reason: 'cells' })
      continue
    }
    const value = cells[1].replace(/[*_`]/g, '').trim()
    if (!all) return value
    found.push(value)
  }
  return all ? found : null
}

/** true khi ô có giá trị thật, không phải "(chưa …)", "-", "TODO" hay để trống - so trên chữ đã chuẩn hoá (cleanCell):
    "(chưa duyệt)" gõ NFD hay có ZWSP chen trước vẫn là chưa. */
export function isFilled(value) {
  return typeof value === 'string' && !NOT_REVIEWED.test(cleanCell(value))
}

/**
 * Phần `<tên> - <YYYY-MM-DD>` - chữ ký Người duyệt, và phần cuối dòng Chạy kiểm: null khi đúng khuôn, tên có chữ và
 * ngày có thật; không thì `{ code, date }` với code 'khuon' / 'ten' / 'ngay'. Một hàm cho cả hai chỗ.
 */
function signatureIssue(text) {
  const who = text.match(/^(.*?)\s*[-–]\s*(\d{4})-(\d{2})-(\d{2})$/)
  if (!who) return { code: 'khuon' }
  if (!/\p{L}/u.test(who[1])) return { code: 'ten' }
  const [y, mo, d] = [who[2], who[3], who[4]].map(Number)
  const day = new Date(Date.UTC(y, mo - 1, d))
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) {
    return { code: 'ngay', date: `${who[2]}-${who[3]}-${who[4]}` }
  }
  return null
}

/**
 * Vì sao giá trị ô Người duyệt CHƯA là chữ ký, hoặc null khi nó đúng khuôn `<tên> - <YYYY-MM-DD>`.
 *
 * Bản trước nhận mọi chữ không bắt đầu bằng "chưa": "Chờ duyệt", "N/A", "Đang chờ khách", một cái tên trần đều là "đã
 * duyệt" (lượt tấn công độc lập 2026-12-24). Danh sách cách nói "chưa duyệt" không bao giờ đủ; một khuôn thì đủ - như
 * phần cuối dòng Chạy kiểm.
 */
export function reviewerProblem(value) {
  if (!isFilled(value)) return 'chưa duyệt'
  const v = cleanCell(value)
  if (/<[^>]*>/.test(v)) return 'còn chỗ giữ chỗ <…> của mẫu'
  const sig = signatureIssue(v)
  if (sig === null) return null
  return sig.code === 'ngay' ? `ngày ${sig.date} không có thật` : 'phải đúng khuôn <tên> - <YYYY-MM-DD>'
}

/** true khi dòng Người duyệt là một chữ ký đúng khuôn. */
export const isReviewed = (value) => reviewerProblem(value) === null

/**
 * Vì sao dòng `| Chạy kiểm |` CHƯA là dấu đã chạy kiểm - hoặc null khi nó đúng khuôn
 * `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>` với kết quả là chạy xanh.
 *
 * Bản đầu nhận mọi chuỗi không phải chỗ giữ chỗ. Một người kiểm độc lập cho `--require-done` thoát 0
 * với chính chuỗi mẫu `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>`, với `N/A`, `...`, `TBD`, và với
 * lời ghi tự nói là hỏng - `npm test · 3/48 ĐỎ`, `không chạy được (bị từ chối quyền)`. Dòng này vẫn là
 * lời khai; nhưng một lời khai tự nói "đỏ" thì công cụ không được đọc thành "đã chạy xanh".
 */
export function testRunProblem(value) {
  if (!isFilled(value)) return 'chưa ghi'
  /* So trên chữ đã chuẩn hoá: "chưa chạy" gõ NFD, có ZWSP chen giữa hay viết `\(chưa chạy\)` vẫn là chưa chạy. */
  const v = cleanCell(value)
  if (/[<>]/.test(v)) return 'còn chỗ giữ chỗ <…> của mẫu'
  /* "chưa chạy", "chưa thử", "dự kiến"… ở BẤT KỲ phần nào: bản trước chỉ soát phần kết quả, nên `npm test (chưa chạy -
     CI hỏng) · xanh · …` hay `… · An (chưa chạy) - <ngày>` lọt (lượt tấn công 2026-12-24). */
  if (/không chạy|chưa chạy|chưa thử|dự kiến|sẽ chạy|từ chối|denied/iu.test(v)) {
    return `"${v}" nói chưa / không chạy - không phải chạy xanh`
  }
  const parts = v.split('·').map((x) => x.trim()).filter(Boolean)
  if (parts.length < 3) return 'phải đủ ba phần <lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>'
  if (!/\d{4}-\d{2}-\d{2}/.test(parts[parts.length - 1])) return 'phần cuối thiếu ngày YYYY-MM-DD'
  /* Phần cuối là `<tên> - <ngày>`: bản v0.3.0 chỉ dò có chuỗi giống ngày, nên `- 2026-99-99` (không
     tên, ngày không có thật) vẫn qua cổng. Tên không kiểm được là ai - nhưng phải có. */
  const sig = signatureIssue(parts[parts.length - 1])
  if (sig?.code === 'khuon') return 'phần cuối phải đúng khuôn <tên> - <YYYY-MM-DD>'
  if (sig?.code === 'ten') return 'phần cuối thiếu tên người chạy kiểm'
  if (sig?.code === 'ngay') return `ngày ${sig.date} không có thật`
  /* Kết quả = mọi phần giữa lệnh và người ghi - bản đầu chỉ soát phần thứ hai, nên
     `npm test · xanh · 3/48 ĐỎ · …` lọt. Chữ bị gạch ngang `~~…~~` là chữ đã RÚT: không tính làm dấu xanh. */
  const result = parts
    .slice(1, -1)
    .join(' · ')
    .replace(/~~[^~]*~~/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  /* Khuôn XÁC ĐỊNH thay cho đoán chữ: phải có chữ báo xanh, và không có số đếm lỗi nào > 0. Bản đầu
     đoán theo danh sách chữ cấm và hỏng cả hai chiều - nhận `45 qua, 3 hỏng`, từ chối `pass 48, fail 0`
     (đúng dạng `node --test` in ra). Danh sách chữ hỏng vẫn là danh sách: thêm "tạch", "vỡ", "panicked", "aborted"
     sau lượt tấn công 2026-12-24 - chữ hỏng chưa có ở đây thì vẫn lọt (dòng này là lời khai, known-issues). */
  const FAIL =
    '(?:failed|failures?|fails?|errors?|lỗi|hỏng|broken|đỏ|trượt|tạch|vỡ|crash(?:ed|es)?|panic(?:ked|s)?|abort(?:ed|s)?|cancell?ed|timed out|timeouts?)'
  /* Tỉ số: `/`, gạch phân số `\u2044` `\u2215`, `of`, `trên`, `trong`. */
  const RATIO = /(\d+)\s*(?:\/|\u2044|\u2215|\bof\b|trên|trong)\s*(\d+)/giu
  /* Không bài nào chạy thì không phải "xanh": `pass 0, fail 0` (đúng dạng node --test in khi không có
     bài kiểm), `0 passed`, `0/0 xanh`, `Tests run: 0`. */
  if (
    /(?<!\d)0\s*(?:passed|passing|pass|xanh|đạt)(?![\p{L}])/iu.test(result) ||
    /(?<![\p{L}])(?:pass(?:ed)?|tests run)\s*[:=]?\s*0(?!\d)/iu.test(result) ||
    [...result.matchAll(RATIO)].some((r) => r[1] === '0' && r[2] === '0')
  ) {
    return `kết quả "${result}" cho thấy không có bài kiểm nào chạy`
  }
  /* Bỏ các số đếm lỗi BẰNG 0 và lời phủ định: `fail 0`, `Failures: 0`, `0 tests failed`,
     `no failures`, `không có test nào đỏ`. */
  const rest = result
    .replace(new RegExp(`(^|[^\\d])0(?:\\s+[\\p{L}]+)?\\s*${FAIL}(?![\\p{L}])`, 'giu'), (m, before) => before)
    .replace(new RegExp(`(?<![\\p{L}])${FAIL}\\s*[:=]?\\s*0(?!\\d)`, 'giu'), '')
    .replace(new RegExp(`(?<![\\p{L}])no\\s+${FAIL}`, 'giu'), '')
    .replace(new RegExp(`không\\s+(?:có\\s+)?(?:[\\p{L}\\s]{0,20}?\\s)?${FAIL}`, 'giu'), '')
  /* Phải có dấu xanh: chữ báo xanh, HOẶC một số đếm lỗi bằng 0 (Maven, RSpec không in chữ "pass"). */
  /* Chữ báo xanh phải đứng thành TỪ: `bypass`, `hook` không phải `pass`, `ok`. Không nhận "qua" - "bỏ
     qua" là bỏ, không phải đạt (người kiểm độc lập chỉ ra). */
  if (!/(?<![\p{L}])(?:xanh|đạt|pass(?:ed|es|ing)?|ok|green|success(?:ful)?)(?![\p{L}])/iu.test(result) && rest === result) {
    return `kết quả "${result}" phải có chữ xanh / đạt / pass, hoặc số lỗi bằng 0`
  }
  if (
    new RegExp(`(?<![\\p{L}])${FAIL}`, 'iu').test(rest) ||
    /exit(?:\s*code)?\s*[:=]?\s*[1-9]/iu.test(rest) ||
    /(?<![\p{L}])(?:ERR!|red)(?![\p{L}])/iu.test(rest) ||
    /(?:❌|✗|✘|✖)\s*\d*[1-9]/u.test(rest) ||
    /(?:không|chưa|chẳng|chả)\s+(?:hề\s+|hết\s+|có\s+)?(?:pass|xanh|đạt|qua)/iu.test(rest) ||
    /(?<![\p{L}])(?:xanh|đạt|pass(?:ed)?|ok|green)\s*[:?=]?\s*(?:không|no|false|chưa)(?![\p{L}])/iu.test(rest) ||
    /(?:\bnot|n't|\bnever)\s+(?:all\s+|been\s+|yet\s+)?(?:pass|ok|green|run)/iu.test(rest)
  ) {
    return `kết quả "${result}" có lỗi / đỏ / không chạy - không phải chạy xanh`
  }
  /* MỌI tỉ số, không chỉ cái đầu: "unit 48/48, e2e 3/5" là chưa đạt hết (bài thi bug nội bộ 2026-12-24). */
  for (const ratio of result.matchAll(RATIO)) {
    if (Number(ratio[1]) !== Number(ratio[2])) return `kết quả "${result}" chưa đạt hết (${ratio[0]})`
  }
  return null
}

/**
 * Ba trường hợp, theo docs/interop.md. Điều quan trọng nhất là trường hợp thứ ba: đọc một định
 * dạng MỚI bằng luật CŨ cho ra kết quả trông hợp lý mà sai, và đó là loại sai không ai kiểm.
 */
export function checkContract(found) {
  if (found === null || found === undefined) {
    return {
      ok: true,
      level: 'nhac',
      message:
        `bảng không khai hợp đồng - đang ĐOÁN là "${CONTRACT}". Bảng sinh trước v0.3.0 không có ` +
        'dòng này; thêm `| Hợp đồng | ' + CONTRACT + ' |` vào bảng thông tin ở đầu file',
    }
  }
  if (found === CONTRACT) return { ok: true, level: null, message: null }
  return {
    ok: false,
    level: 'error',
    message:
      `bảng khai hợp đồng "${found}", công cụ này chỉ đọc được "${CONTRACT}". ` +
      'KHÔNG đọc tiếp - đọc định dạng lạ bằng luật cũ cho ra kết quả trông đúng mà sai. ' +
      'Nâng công cụ, hoặc sửa dòng khai nếu bảng thật sự là ' + CONTRACT,
  }
}

/* ------------------------------------------------------------------ mã truy vết @parity */

const CODE_EXT = new Set([
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.html', '.css', '.scss',
])
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', 'out'])

/**
 * Mọi mã trong MỘT dòng: `@parity: M5` hoặc `@parity: M5, M18, M19`.
 *
 * Bản trước chỉ đọc mã ĐẦU. `convert` tự viết `// @parity: M5, M18, M19` khi một đoạn code phục vụ
 * nhiều dòng bảng - một người dùng thử thấy `--trace` báo "M18, M19 không có mã nào trong code"
 * trong khi chúng nằm ngay đó. Một công cụ truy vết đọc sai chú thích do chính bộ của nó sinh ra.
 */
export function parseTraceIds(line) {
  /* MỌI dấu `@parity:` trên dòng, không chỉ dấu đầu: JSX hay viết hai chú thích trên một dòng, và bản trước bỏ qua mã
     thứ hai - mã mồ côi lọt, script in "khớp hai chiều" (bài thi bug nội bộ 2026-12-24). */
  const ids = []
  for (const m of line.matchAll(/@parity:\s*([A-Za-z]+-?\d+(?:\s*,\s*[A-Za-z]+-?\d+)*)/g)) {
    ids.push(...m[1].split(',').map((s) => s.trim()))
  }
  return ids
}

/** Quét một thư mục code, trả về mọi mã `@parity: <ID>` kèm chỗ tìm thấy. */
export function scanTraceCodes(dir) {
  const found = new Map() // ID -> [{ file, line }]
  /*
   * PHÂN BIỆT "thư mục không có" với "thư mục không có mã nào".
   *
   * Bản đầu nuốt lỗi `readdirSync` và trả về Map rỗng, nên gõ nhầm tên thư mục cho ra câu
   * "Mã truy vết: khớp hai chiều." kèm mã thoát 0 - một khẳng định DƯƠNG dựng trên 0 file quét
   * được. Đây đúng là lớp "xanh vì không còn quét được gì" mà cả bộ gói viết ra để chống.
   */
  let rootError = null
  let filesRead = 0
  try {
    readdirSync(dir)
  } catch (err) {
    rootError = `không đọc được thư mục code "${dir}": ${err.code ?? err.message}`
    return { codes: found, scanError: rootError }
  }
  const walk = (d) => {
    let entries
    try {
      entries = readdirSync(d, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of entries) {
      if (SKIP_DIR.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) {
        walk(p)
        continue
      }
      if (!CODE_EXT.has(extname(e.name))) continue
      filesRead += 1
      let text
      try {
        text = readFileSync(p, 'utf8')
      } catch {
        continue
      }
      text.split(/\r?\n/).forEach((line, i) => {
        for (const id of parseTraceIds(line)) {
          if (!found.has(id)) found.set(id, [])
          found.get(id).push({ file: p, line: i + 1 })
        }
      })
    }
  }
  walk(dir)
  /* Thư mục CÓ THẬT nhưng không có file code nào cũng là "quét 0 file". Trỏ nhầm vào `build/`
     hay một thư mục cha sai là chuyện thường, và câu "khớp hai chiều" trên 0 file vẫn là một
     khẳng định dựng trên không có gì - đúng câu chú thích ở đầu hàm này đã viết. */
  return { codes: found, scanError: null, filesRead }
}

/**
 * So hai chiều.
 *
 * Chiều NẶNG: code mang mã mà bảng không có dòng nào - gần như luôn là ai đó xoá một dòng khỏi
 * bảng trong khi code vẫn trỏ vào nó. Đây là LỖI.
 *
 * Chiều NHẸ: dòng DONE mà không chỗ nào trong code mang mã - có thể chỉ là chưa gắn chú thích
 * (rất thường), cũng có thể là code đã bị xoá. Không phân biệt được hai thứ đó, nên mặc định là
 * NHẮC. `--trace-strict` nâng lên thành lỗi khi dự án đã quyết gắn mã cho mọi dòng.
 *
 * NHIỀU BẢNG MỘT LƯỢT (`parity-*.md --trace src`, đúng lệnh mẫu CI dặn): `others` là mã của các bảng KHÁC trong lượt,
 * `Map<mã, [file]>`. Mọi bảng so với cùng một thư mục code, nên:
 *   - mã có ở bảng khác thì không phải mã mồ côi của bảng này (bản trước báo mã M2 của màn B là "dòng đã bị xoá" ở
 *     bảng màn A - đỏ oan);
 *   - mã có ở HAI bảng thì không biết đoạn code mang nó thuộc màn nào: mã M1 của màn B che dòng DONE M1 của màn A dù
 *     code màn A đã mất (xanh giả). Trả về `sharedIds` - người gọi không được nói "khớp" (bài thi bug nội bộ 2026-12-24).
 */
export function compareTrace(rows, scan, others = new Map()) {
  /* Nhận thẳng kết quả của scanTraceCodes: { codes, scanError }. Quét hỏng thì KHÔNG so gì cả -
     so một bảng với một tập rỗng luôn cho ra "không có mã mồ côi", và đó là câu trả lời sai. */
  const { codes: traces, scanError } = scan
  if (scanError) return { orphanCodes: [], untracedRows: [], sharedIds: [], scanError, filesRead: 0 }

  const ids = new Set(rows.map((r) => r.id))
  const orphanCodes = []
  for (const [id, places] of traces) {
    if (!ids.has(id) && !others.has(id)) orphanCodes.push({ id, places })
  }
  const untracedRows = rows.filter((r) => r.status === 'DONE' && !traces.has(r.id))
  const sharedIds = [...ids].filter((id) => others.has(id)).map((id) => ({ id, files: others.get(id) }))
  const doneRows = rows.filter((r) => r.status === 'DONE').length
  return { orphanCodes, untracedRows, sharedIds, scanError: null, filesRead: scan.filesRead ?? 0, codesFound: traces.size, doneRows }
}

function report(file, result, { allowTodo, allowMissing, quiet, trace, traceStrict, requireReview, requireDone, allowDiff }, run = {}) {
  const hard = result.issues.filter((i) => i.level === 'error')
  const todoBlocks = !allowTodo && result.todo.length > 0
  const checklistOpen = result.checklist.total - result.checklist.ticked

  /* Hợp đồng file: sai version thì DỪNG, không đọc tiếp. Xem docs/interop.md. */
  const contract = checkContract(result.contract)

  /*
   * MISSING PHẢI CHẶN.
   *
   * Tới v0.3.0 nó chỉ sinh một dòng NHẮC. Hệ quả: `templates/parity-gate.yml` khai "cổng đỏ khi
   * còn MISSING", người dùng chép cổng đó về CI của họ, cổng xanh - trên một bảng đang ghi rõ
   * "code thiếu so với thiết kế". Một người duyệt độc lập tìm ra chỗ này bằng cách CHẠY, không
   * bằng cách đọc bài kiểm.
   *
   * `MISSING` theo đúng định nghĩa ở mọi trang tài liệu là "việc PHẢI SỬA, không cố ý". Thứ phải
   * sửa mà không chặn gì thì nó chỉ là một dòng chữ. Ai đang làm dở dùng `--allow-missing`, giống
   * như `--allow-todo`.
   */
  const missingBlocks = !allowMissing && result.missing.length > 0

  let traceReport = null
  if (trace !== null && contract.ok) {
    /* Một lượt quét code cho cả lượt chạy (main truyền vào), và mã của các bảng KHÁC trong lượt - xem compareTrace. */
    traceReport = compareTrace(result.rows, run.scan ?? scanTraceCodes(trace), run.others ?? new Map())
  }
  const traceBlocks =
    traceReport !== null &&
    (traceReport.scanError !== null ||
      traceReport.orphanCodes.length > 0 ||
      (traceStrict && traceReport.filesRead === 0) ||
      (traceStrict && traceReport.untracedRows.length > 0) ||
      (traceStrict && traceReport.sharedIds.length > 0))

  /* `--require-review`: điều kiện vào Pha 2 (skill `convert`). Không có cờ thì chỉ in ra, không chặn -
     bảng đang soạn ở Pha 1 chưa duyệt là chuyện bình thường. */
  /* Hai dòng Người duyệt: không biết dòng nào thật - không tính là đã duyệt (như Chạy kiểm, Quy trình). */
  const reviewerRows = result.reviewerCount ?? 0
  const reviewerIssue = result.reviewer === null ? null : reviewerProblem(result.reviewer)
  const reviewed = reviewerRows <= 1 && result.reviewer !== null && reviewerIssue === null
  const reviewBlocks = Boolean(requireReview) && !reviewed

  /*
   * `--require-done`: cổng nghĩa là MÀN XONG. Mặc định cổng KHÔNG chặn BLOCKED (chặn người ta vì thứ
   * họ đang chờ người khác trả lời là cổng sẽ bị gỡ); cờ này dành cho ai muốn cổng khẳng định nhiều
   * hơn "bảng không có lỗ".
   *
   * DIFF KHÔNG TỰ ĐỘNG LÀ XONG. Bản đầu tính DIFF là xong, trong khi chính người dựng là người đánh
   * DIFF (`convert` cho phép) - hội đồng soát dựng được một màn bỏ hẳn bước hỏi lại trước khi xoá,
   * đánh DIFF kèm lý do ngụy biện, và cổng mạnh nhất vẫn thoát 0. `--allow-diff` là dự án nói rõ
   * trong cấu hình CI rằng mọi DIFF đã có người quyết - một dòng ai cũng đọc được khi duyệt CI.
   *
   * DONE PHẢI CÓ DẤU ĐÃ CHẠY KIỂM. Chữ DONE trần là tự khai; cổng đòi thêm dòng `Chạy kiểm`.
   */
  const notDone = result.rows.filter((r) => r.status !== 'DONE' && !(allowDiff && r.status === 'DIFF'))
  const testRunIssue =
    result.testRunCount > 1
      ? `có ${result.testRunCount} dòng | Chạy kiểm | trong bảng thông tin - giữ đúng một dòng`
      : testRunProblem(result.testRun)
  const doneUnverified = result.counts.DONE > 0 && testRunIssue !== null
  const doneBlocks = Boolean(requireDone) && (notDone.length > 0 || doneUnverified)
  /* Dòng DONE mà vẫn có mặt ở Danh sách lệch: danh sách đã cũ (thường là mục "chờ chạy kiểm" quên
     xoá sau khi chạy). Người đọc sau - kể cả `review` - đọc danh sách đó như sự thật. */
  const staleDeviation = result.rows.filter((r) => r.status === 'DONE' && result.diffMentions.includes(r.id))

  /* Dòng `Quy trình`: ghi sai thì ĐỎ (không đoán chế độ thay người ghi); `nhẹ` thì luôn NHẮC, kể cả --quiet - cổng
     xanh của một màn đi đường nhẹ không được trông giống hệt cổng xanh của một màn đã có vai khác soát. */
  const mode = processMode(result.process)
  const processProblem =
    (result.processCount ?? 0) > 1
      ? `có ${result.processCount} dòng | Quy trình | trong bảng thông tin - giữ đúng một dòng`
      : mode === null
        ? `| Quy trình | phải bắt đầu bằng "đủ" hoặc "nhẹ", đang là "${result.process}"`
        : null

  /* Dòng mang nhãn bảng thông tin mà script không đọc được (unreadableInfoRows): LỖI, kể cả không có cờ nào - người
     ghi tưởng đã khai mà script không thấy. Câu LỖI phải nói cách sửa. */
  const unreadable = result.infoUnreadable ?? []
  const infoProblems = unreadable.map((u) =>
    u.reason === 'pipe'
      ? `dòng ${u.line} "${u.text}" có nhãn ${u.name} nhưng không mở bằng dấu | - script KHÔNG đọc dòng này. ` +
        `Sửa: mở dòng bằng dấu |, viết thành | ${u.name} | <giá trị> |`
      : `dòng ${u.line}: dòng | ${u.name} | phải có đúng hai ô (nhãn | giá trị) - không đọc được: ${u.text}. ` +
        `Sửa: viết thành | ${u.name} | <giá trị> |, mở và đóng bằng dấu |`
  )
  /* Nhãn đứng trước `|` quá một lần trên chữ thô (repeatedInfoLabels): LỖI, kể cả không có cờ nào. */
  for (const r of result.infoRepeated ?? []) {
    infoProblems.push(
      `nhãn ${r.name} đứng trước dấu | ${r.lines.length} lần ở phần đầu file (dòng ${r.lines.join(', ')}) - đếm cả trong ` +
        `chú thích, khối code, HTML. Giữ đúng một dòng | ${r.name} | … | trong bảng thông tin; ví dụ hay dòng cũ thì ` +
        'chuyển xuống dưới mục ## đầu tiên'
    )
  }
  /* Còn một dòng Quy trình không đọc được (hay bị đếm hai lần) thì không biết chế độ nào thật - không nhắc như đã chọn nhẹ. */
  const processUnread =
    unreadable.some((u) => u.name === 'Quy trình') || (result.infoRepeated ?? []).some((r) => r.name === 'Quy trình')

  const ok =
    hard.length === 0 && !todoBlocks && !missingBlocks && contract.ok && !traceBlocks && !reviewBlocks &&
    !doneBlocks && processProblem === null && infoProblems.length === 0

  /*
   * Sai hợp đồng thì DỪNG TRƯỚC KHI in bất kỳ con số nào. Bản trước in "57 dòng: DONE 0 · …" rồi
   * mới báo LỖI hợp đồng - tức là đưa ra màn hình đúng thứ con số mà câu báo lỗi ngay dưới nói là
   * "trông đúng mà sai". Một người dùng thử độc lập chỉ ra chỗ này. Con số đọc bằng luật cũ không
   * được tồn tại, kể cả trong log.
   */
  if (contract.level === 'error') {
    console.log(`\n${file}`)
    console.log(`  LỖI  hợp đồng file: ${contract.message}`)
    return 2
  }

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
  /* Dưới --quiet trên bảng đạt, phần đầu (tên file, dòng đếm) không in - nhưng dòng NHẮC thì CỐ Ý vẫn in. Bản trước để
     NHẮC đứng trơ trọi: chạy `parity-*.md --quiet` thì không biết nó của bảng nào (bài thi bug nội bộ 2026-12-24). Mọi
     dòng dưới đây đi qua `say`: tên file in trước dòng đầu tiên được in, nếu chưa in. */
  let headed = !ok || !quiet
  const say = (line) => {
    if (!headed) console.log(`\n${file}`)
    headed = true
    console.log(line)
  }

  if (contract.level === 'nhac') say(`  NHẮC ${contract.message}`)

  for (const p of infoProblems) say(`  LỖI  ${p}`)
  if (processProblem !== null) say(`  LỖI  ${processProblem}`)
  else if (mode === 'nhe' && !processUnread) {
    say(
      `  NHẮC Quy trình nhẹ (${file}): Pha 3 (một vai khác chấm code) được bỏ qua theo lựa chọn ghi trong bảng - bảng xanh ` +
        'KHÔNG có nghĩa là đã có người thứ hai soát. Muốn soát thì chạy Pha 3 (review) cho màn này'
    )
  }

  if (requireDone && notDone.length > 0) {
    const diffPart = allowDiff ? '' : ` · DIFF ${result.counts.DIFF}`
    say(
      `  LỖI  --require-done: còn ${notDone.length} dòng chưa DONE ` +
        `(BLOCKED ${result.counts.BLOCKED} · TODO ${result.counts.TODO} · MISSING ${result.counts.MISSING}${diffPart})` +
        (!allowDiff && result.counts.DIFF > 0
          ? ' - DIFF do người dựng tự đánh; khi mọi dòng DIFF đã có người quyết thì thêm --allow-diff'
          : '')
    )
  }
  if (doneUnverified) {
    const head = requireDone ? 'LỖI ' : 'NHẮC'
    say(
      `  ${head} ${result.counts.DONE} dòng DONE nhưng bảng thông tin chưa ghi đã chạy kiểm ` +
        `(| Chạy kiểm | <lệnh> · <kết quả> · <tên> - <ngày> |${result.testRun === null ? '' : `, đang là "${result.testRun}": ${testRunIssue}`}) ` +
        '- chữ DONE trần là tự khai'
    )
  }
  if (staleDeviation.length > 0) {
    say(
      `  NHẮC ${staleDeviation.length} dòng DONE vẫn còn ở Danh sách lệch: ` +
        staleDeviation.map((r) => r.id).join(', ') +
        ' - danh sách đã cũ; xoá mục đó, hoặc trạng thái DONE là sai'
    )
  }
  if (result.fencedRows.length > 0) {
    say(
      `  NHẮC ${result.fencedRows.length} dòng giống dòng bảng nằm trong khối code hoặc <!-- --> ` +
        `(dòng ${result.fencedRows.join(', ')}) - KHÔNG được đếm. Ví dụ thì không sao; nếu là bảng thật ` +
        'thì khối đó đóng sai chỗ'
    )
  }

  /* 0 dòng DONE: in RA, kể cả --quiet. Một bảng hợp lệ mà chưa có dòng nào được đối chiếu vẫn đi qua
     cổng mặc định - một người dùng thử thấy bảng 0 DONE / 33 BLOCKED cho ra "Bảng dùng được", thoát 0.
     Không chặn (đó là quyết định của cổng mặc định), nhưng không được im. */
  if (result.rows.length > 0 && result.counts.DONE === 0 && !doneBlocks) {
    say(
      `  NHẮC chưa có dòng nào DONE (${result.rows.length} dòng) - bảng không có lỗ, nhưng màn chưa có gì ` +
        'được đối chiếu. Muốn cổng nghĩa là màn đã xong thì thêm --require-done'
    )
  }

  if (reviewBlocks) {
    say(
      reviewerRows > 1
        ? `  LỖI  có ${reviewerRows} dòng | Người duyệt | trong bảng thông tin - giữ đúng một dòng; chưa được vào Pha 2`
        : result.reviewer === null
          ? '  LỖI  bảng chưa có dòng | Người duyệt | <tên> - <YYYY-MM-DD> | trong bảng thông tin - chưa được vào Pha 2'
          : reviewerIssue === 'chưa duyệt'
            ? `  LỖI  bảng chưa được duyệt (Người duyệt: "${result.reviewer}") - chưa được vào Pha 2`
            : `  LỖI  Người duyệt "${result.reviewer}" chưa là chữ ký: ${reviewerIssue} - chưa được vào Pha 2`
    )
  } else if (!quiet) {
    say(
      reviewerRows > 1
        ? `  Người duyệt: (có ${reviewerRows} dòng | Người duyệt | - không biết dòng nào thật, chưa tính là đã duyệt)`
        : reviewed
          ? `  Người duyệt: ${result.reviewer}`
          : result.reviewer !== null && reviewerIssue !== 'chưa duyệt'
            ? `  Người duyệt: (chưa duyệt - "${result.reviewer}" ${reviewerIssue})`
            : '  Người duyệt: (chưa duyệt)'
    )
  }

  for (const i of hard) say(`  LỖI  ${i.id} (dòng ${i.line}): ${i.message}`)
  if (todoBlocks) {
    const ids = result.todo.map((t) => t.id).join(', ')
    say(`  LỖI  còn ${result.todo.length} dòng TODO: ${ids}`)
  }
  /* Nhắc về state phải in CẢ KHI bảng đạt. Trước đây chỉ in lúc đã đỏ vì lý do khác - tức là im
     đúng lúc cần nhắc nhất, vì bảng đạt là lúc người ta định dừng lại. */
  if (checklistOpen > 0) {
    say(
      `  NHẮC còn ${checklistOpen}/${result.checklist.total} state chưa chạy và xem tận mắt - ` +
        'đây là chỗ bắt phần lớn cái thiếu'
    )
  }
  if (result.missing.length > 0) {
    const head = missingBlocks ? 'LỖI ' : 'NHẮC'
    say(
      `  ${head} ${result.missing.length} dòng MISSING là việc PHẢI SỬA (không phải việc chờ người quyết): ` +
        result.missing.map((m) => m.id).join(', ') +
        (missingBlocks ? '' : ' - đang bỏ qua vì có --allow-missing')
    )
  }

  if (traceReport !== null) {
    if (traceReport.scanError) {
      say(
        `  LỖI  ${traceReport.scanError} - KHÔNG kết luận gì về mã truy vết. ` +
          'Quét 0 file mà báo "khớp" là một khẳng định dựng trên không có gì.'
      )
    }
    for (const o of traceReport.orphanCodes) {
      const where = o.places.map((p) => `${p.file}:${p.line}`).join(', ')
      say(
        `  LỖI  code mang mã ${o.id} mà bảng không có dòng nào: ${where}` +
          ' - dòng đó đã bị xoá khỏi bảng trong khi code vẫn trỏ vào nó'
      )
    }
    if (traceReport.untracedRows.length > 0) {
      const ids = traceReport.untracedRows.map((r) => r.id).join(', ')
      const head = traceStrict ? 'LỖI ' : 'NHẮC'
      say(
        `  ${head} ${traceReport.untracedRows.length} dòng DONE không có mã nào trong code: ${ids}` +
          ' - hoặc chưa gắn `// @parity: <ID>`, hoặc code đã bị xoá'
      )
    }
    if (traceReport.sharedIds.length > 0) {
      const head = traceStrict ? 'LỖI ' : 'NHẮC'
      const list = traceReport.sharedIds.map((s) => `${s.id} (cả ở ${s.files.map((f) => basename(f)).join(', ')})`).join(', ')
      say(
        `  ${head} mã ${list} có ở hơn một bảng trong lượt chạy này - mọi bảng so với cùng một thư mục code, nên không ` +
          'biết đoạn code mang mã đó thuộc màn nào; KHÔNG kết luận "khớp". Sửa: mỗi màn một tiền tố mã riêng (sinh bảng ' +
          'bằng scan-design.mjs … --id-prefix DON-), hoặc chạy check-parity riêng từng bảng với --trace trỏ vào thư mục ' +
          'code của màn đó'
      )
    }
    if (traceReport.scanError === null && traceReport.filesRead === 0) {
      /* Đầu dòng phải theo `--trace-strict`, như mọi dòng khác ở trên. Với `--trace-strict` thì
         dòng này LÀ lý do thoát 1, và một job CI đỏ mà trong log không có lấy một chữ "LỖI" thì
         người đọc không tìm được chỗ hỏng - họ đi tìm ở nơi khác, rồi kết luận CI bị chập. */
      const head = traceStrict ? 'LỖI ' : 'NHẮC'
      say(
        `  ${head} quét 0 file code trong thư mục đó - KHÔNG kết luận gì về mã truy vết.` +
          ' Trỏ nhầm thư mục (build/, dist/, thư mục cha sai) là chuyện thường.'
      )
    } else if (
      traceReport.scanError === null &&
      traceReport.orphanCodes.length === 0 &&
      traceReport.untracedRows.length === 0 &&
      traceReport.sharedIds.length === 0
    ) {
      /* Bảng 0 DONE và code 0 mã thì "khớp" chỉ vì không có gì để lệch - bản v0.3.0 vẫn in "khớp hai
         chiều", đọc như đã đối chiếu xong. Nói đúng là chưa đối chiếu gì, và luôn kèm số đếm. */
      if (traceReport.doneRows === 0 && traceReport.codesFound === 0) {
        say('  NHẮC Mã truy vết: chưa có gì để đối chiếu - bảng 0 dòng DONE, code 0 mã `@parity`.')
      } else if (!quiet) {
        /* Dòng THÀNH CÔNG: --quiet không in (bản trước in, trái trợ giúp - bài thi bug nội bộ 2026-12-24). */
        say(
          `  Mã truy vết: khớp hai chiều (${traceReport.doneRows} dòng DONE · ${traceReport.codesFound} mã trong code).`
        )
      }
    }
  }

  if (ok && !quiet) {
    /* Nói rõ "BẢNG dùng được", không phải "màn dùng được". Một bảng đầy dòng lệch vẫn là bảng hợp
       lệ - nhưng màn thì chưa xong, và hai câu đó rất dễ bị đọc nhầm thành một. */
    const parts = []
    if (result.counts.DIFF + result.counts.BLOCKED > 0) {
      parts.push(`còn ${result.counts.DIFF} dòng lệch có chủ ý, ${result.counts.BLOCKED} dòng BLOCKED đang chờ`)
    }
    if (result.missing.length > 0) parts.push(`${result.missing.length} dòng phải sửa`)
    if (checklistOpen > 0) parts.push(`${checklistOpen} state chưa xem`)
    say(`  Bảng dùng được${parts.length > 0 ? ' - ' + parts.join(', ') : ''}.`)
  }
  return ok ? 0 : 1
}

/**
 * Đối số có `*` / `?` mà không phải tên một file có thật: tự mở rộng trong thư mục của nó. README và mẫu CI dặn
 * `check-parity.mjs parity-*.md`; bash mở rộng giùm, còn PowerShell và cmd đưa nguyên chuỗi `parity-*.md` vào, và bản
 * trước báo "không đọc được: ENOENT" - người dùng Windows không biết vì sao (vòng người ngoài v0.4). Không khớp file nào
 * thì vẫn là lỗi, và nói đúng lý do. Trả `[{ file, error? }]`.
 */
function expandPatterns(files) {
  const out = []
  for (const f of files) {
    if (!/[*?]/.test(f) || existsSync(f)) {
      out.push({ file: f })
      continue
    }
    const dir = dirname(f)
    const re = new RegExp(
      '^' + basename(f).replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.') + '$'
    )
    let names = []
    try {
      names = readdirSync(dir).filter((n) => re.test(n)).sort()
    } catch {
      names = []
    }
    if (names.length === 0) out.push({ file: f, error: `không có file nào khớp mẫu "${f}"` })
    for (const n of names) out.push({ file: join(dir, n) })
  }
  return out
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const bye = (code) => process.exit(args.exitZero ? 0 : code)
  if (args.help || args.files.length === 0) {
    console.log(HELP)
    if (args.help) process.exit(0)
    return bye(2)
  }
  /* Mã thoát lấy theo file NẶNG nhất: 2 = không đọc được file hay định dạng (không mở được, sai
     hợp đồng, không có bảng nào) · 1 = bảng còn chỗ hở. Bản trước trả 1 cho mọi thứ, trong khi
     tài liệu hứa 2 cho lỗi file - một CI không phân biệt được "không đọc nổi định dạng" với "còn
     dòng TODO". Một người dùng thử độc lập chỉ ra. */
  /* Đọc MỌI bảng trước rồi mới báo: --trace cần biết mã của các bảng khác trong lượt (xem compareTrace). Thứ tự in giữ
     nguyên thứ tự file. */
  const tables = expandPatterns(args.files).map(({ file, error }) => {
    if (error !== undefined) return { file, error }
    try {
      return { file, result: parseParity(readFileSync(file, 'utf8')) }
    } catch (err) {
      return { file, error: err.message }
    }
  })
  const scan = args.trace !== null ? scanTraceCodes(args.trace) : null
  /* Mã → các bảng có nó; chỉ bảng sẽ được đối chiếu (đọc được, có dòng, hợp đồng đúng). */
  const idsByTable = tables
    .filter((t) => t.result && t.result.rows.length > 0 && checkContract(t.result.contract).ok)
    .map((t) => ({ file: t.file, ids: new Set(t.result.rows.map((r) => r.id)) }))
  let worst = 0
  for (const { file, result, error } of tables) {
    if (error !== undefined) {
      /* KHÔNG dừng cả lượt. `parity-*.md` thường khớp nhiều file (đúng cách templates/parity-gate.yml
         dùng nó), và dừng ở file đầu tiên đọc không được nghĩa là mọi bảng còn lại không ai kiểm -
         trong khi lượt chạy vẫn kết thúc, chỉ với mã thoát khác. */
      console.log(`\n${file}\n  LỖI  không đọc được: ${error}`)
      worst = 2
      continue
    }
    if (result.rows.length === 0) {
      console.log(`\n${file}\n  LỖI  không thấy dòng bảng nào dạng | M1 | ... | TRẠNG THÁI |`)
      worst = 2
      continue
    }
    const others = new Map()
    for (const t of idsByTable) {
      if (t.file === file) continue
      for (const id of t.ids) others.set(id, [...(others.get(id) ?? []), t.file])
    }
    worst = Math.max(worst, report(file, result, args, { scan, others }))
  }
  return bye(worst)
}

if (process.argv[1]?.endsWith('check-parity.mjs')) main()
