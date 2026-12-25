import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  parseParity,
  checkContract,
  scanTraceCodes,
  compareTrace,
  CONTRACT,
  readContractLine,
  readTestRun,
  fenceStep,
  commentStep,
  testRunProblem,
  quoteStep,
  blockWalker,
  splitLines,
  cleanCell,
  splitCells,
  isFilled,
} from '../scripts/check-parity.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const CLI = join(ROOT, 'scripts', 'check-parity.mjs')

const HEAD = '| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |\n|---|---|---|---|---|---|'

function writeTemp(name, text) {
  const dir = mkdtempSync(join(tmpdir(), 'parity-'))
  const file = join(dir, name)
  writeFileSync(file, text, 'utf8')
  return file
}

/** Chạy CLI, trả về mã thoát (không ném khi khác 0). */
function runCli(file, ...flags) {
  try {
    execFileSync(process.execPath, [CLI, file, ...flags], { encoding: 'utf8' })
    return 0
  } catch (err) {
    return err.status ?? -1
  }
}

test('bảng đầy đủ thì dùng được', () => {
  const text = `# Bảng
${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc, định dạng ngày | DONE |
| M2 | Nút lưu | - | 12 | lưu rồi đóng | DONE |

## State đã chạy và xem tận mắt
- [x] Tạo mới
- [x] Rỗng
`
  const r = parseParity(text)
  assert.equal(r.issues.length, 0)
  assert.equal(r.todo.length, 0)
  assert.equal(r.counts.DONE, 2)
  assert.equal(r.checklist.ticked, 2)
  assert.equal(runCli(writeTemp('ok.md', text)), 0)
})

test('còn dòng TODO thì chưa xong', () => {
  const text = `${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc | DONE |
| M2 | Nút lưu | - | 12 |  | TODO |
`
  const r = parseParity(text)
  assert.equal(r.todo.length, 1)
  assert.equal(r.todo[0].id, 'M2')

  const file = writeTemp('todo.md', text)
  assert.equal(runCli(file), 1, 'mặc định phải đỏ')
  assert.equal(runCli(file, '--allow-todo'), 0, 'cờ --allow-todo thì cho qua')
})

test('đánh DIFF mà không ghi vào Danh sách lệch là cắt bớt rồi im', () => {
  const text = `${HEAD}
| M1 | Bảng lịch sử | - | 20 | hiện 10 dòng gần nhất | DIFF |

## Danh sách lệch (cần người quyết)
| # | Lệch chỗ nào | Vì sao | Xử lý tạm |
|---|---|---|---|
|  |  |  |  |
`
  const r = parseParity(text)
  assert.equal(r.issues.length, 1)
  assert.match(r.issues[0].message, /Danh sách lệch/)
  assert.equal(runCli(writeTemp('diff.md', text)), 1)
})

test('đánh DIFF có ghi vào Danh sách lệch thì hợp lệ', () => {
  const text = `${HEAD}
| M1 | Bảng lịch sử | - | 20 | hiện 10 dòng gần nhất | DIFF |

## Danh sách lệch (cần người quyết)
| # | Lệch chỗ nào | Vì sao | Xử lý tạm |
|---|---|---|---|
| M1 | chưa phân trang | phía máy chủ chưa có endpoint | hiện 10 dòng, người dùng đã biết |
`
  const r = parseParity(text)
  assert.deepEqual(r.issues, [])
  assert.equal(runCli(writeTemp('diff-ok.md', text)), 0)
})

test('đánh DONE mà bỏ trống hành vi thì không chứng minh được gì', () => {
  const text = `${HEAD}
| M1 | Nút gửi duyệt | - | 18 |  | DONE |
`
  const r = parseParity(text)
  assert.equal(r.issues.length, 1)
  assert.match(r.issues[0].message, /không ghi hành vi/)
  assert.equal(runCli(writeTemp('empty-behaviour.md', text)), 1)
})

test('trạng thái viết sai bị bắt, không bị bỏ qua im lặng', () => {
  const text = `${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc | XONG |
| M2 | Ô tên | text | 11 | bắt buộc |  |
`
  const r = parseParity(text)
  assert.equal(r.issues.length, 2)
  for (const i of r.issues) assert.match(i.message, /không hợp lệ/)
})

test('file không có dòng bảng nào thì báo lỗi, không báo xanh', () => {
  const file = writeTemp('empty.md', '# Bảng đối chiếu\n\nChưa viết gì.\n')
  /* 2, không phải 1: không có bảng nào là LỖI ĐỊNH DẠNG, không phải "bảng còn hở". Bài kiểm này
     từng khoá mã 1 - tức khoá đúng hành vi trái tài liệu (method/SKILL.md: "2 lỗi file"). */
  assert.equal(runCli(file), 2)
})

test('trạng thái viết thường hay viết hoa đều nhận', () => {
  const text = `${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc | done |
`
  assert.deepEqual(parseParity(text).issues, [])
})

test('HỒI QUY: một dấu gạch KHÔNG tính là đã ghi hành vi', () => {
  /* Luận điểm bán hàng của script là "DONE mà không ghi hành vi thì không chứng minh gì". Bản đầu
     chỉ kiểm ô RỖNG, nên một dấu "-" lọt qua - và nó chứng minh đúng bằng chữ DONE. */
  const text = `${HEAD}
| M1 | Nút lưu | x | 1 | - | DONE |
| M2 | Nút gửi | x | 2 | ok | DONE |
| M3 | Nút xoá | x | 3 | · | DONE |
`
  const r = parseParity(text)
  assert.equal(r.issues.length, 3, 'cả ba ô "hành vi" đều vô nghĩa')
  for (const i of r.issues) assert.match(i.message, /hành vi/)
  assert.equal(runCli(writeTemp('dash.md', text)), 1)
})

test('HỒI QUY: bảng KHÁC không có cột Trạng thái thì không bị đọc nhầm', () => {
  /* Tài liệu khuyên ghi thêm bảng "dòng đã xoá khỏi bảng và vì sao". Bản đầu đọc cột cuối của bảng
     đó thành trạng thái rồi báo lỗi oan - làm đúng tài liệu lại bị script chặn. */
  const text = `## (a) Trường
${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc, định dạng ngày | DONE |

## Dòng đã xoá khỏi bảng (và vì sao)

| # | Vì sao xoá |
|---|------------|
| M9 | bộ dò liệt kê thừa, đây là hằng số cấu hình biểu đồ |
`
  const r = parseParity(text)
  assert.equal(r.rows.length, 1, 'chỉ bảng đối chiếu mới được đọc')
  assert.deepEqual(r.issues, [])
  assert.equal(runCli(writeTemp('removed-rows.md', text)), 0)
})

test('trạng thái MISSING là việc phải sửa, không cần có mặt ở Danh sách lệch', () => {
  const text = `${HEAD}
| M1 | Nhánh khoản bị loại | - | 69 | bắt lý do + khoá ô số tiền | MISSING |
`
  const r = parseParity(text)
  assert.deepEqual(r.issues, [], 'MISSING không đòi khai báo ở Danh sách lệch')
  assert.equal(r.missing.length, 1)

  /* Tới v0.3.0 bài kiểm này đòi mã thoát 0 - tức nó KHOÁ CỨNG đúng hành vi sai, và vì vậy không
     ai phát hiện ra rằng `MISSING` chẳng chặn gì trong khi mọi trang tài liệu gọi nó là "việc
     phải sửa". Một bài kiểm đóng đinh hành vi sai còn tệ hơn không có bài kiểm nào. */
  assert.equal(runCli(writeTemp('missing.md', text)), 1, 'MISSING phải làm đỏ')
  assert.equal(runCli(writeTemp('missing.md', text), '--allow-missing'), 0)
})

test('checklist state được nhắc NGAY CẢ khi bảng đã đạt', () => {
  const text = `${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc, định dạng ngày | DONE |

## State đã chạy và xem tận mắt
- [x] Tạo mới
- [ ] Sửa
- [ ] Rỗng
`
  const file = writeTemp('state.md', text)
  let out = ''
  try {
    out = execFileSync(process.execPath, [CLI, file], { encoding: 'utf8' })
  } catch (err) {
    out = err.stdout ?? ''
  }
  assert.match(out, /còn 2\/3 state chưa chạy/, 'im đúng lúc cần nhắc nhất là hỏng')
  assert.match(out, /Bảng dùng được/, 'phải nói rõ BẢNG dùng được, không phải màn dùng được')
})

test('đếm được nhiều nhóm bảng trong cùng một file', () => {
  const text = `## (a) Trường
${HEAD}
| M1 | Ô ngày | date | 10 | bắt buộc | DONE |

## (c) Bảng nhánh
${HEAD}
| M2 | loại khoản chi | 4 nhánh | 66 | mỗi nhánh một luật | DONE |
`
  assert.equal(parseParity(text).rows.length, 2)
})

/* ===================================================================== v0.3.0
 * Hợp đồng file (docs/interop.md) và mã truy vết @parity.
 *
 * Phần đáng canh nhất là nhánh "version LẠ": đọc một định dạng mới bằng luật cũ cho ra kết quả
 * TRÔNG HỢP LÝ mà sai - loại sai không ai kiểm, vì không có gì đỏ.
 */

test('hợp đồng: đúng version thì im lặng', () => {
  const r = checkContract(CONTRACT)
  assert.equal(r.ok, true)
  assert.equal(r.level, null)
})

test('hợp đồng: THIẾU dòng khai thì NHẮC, vẫn chạy tiếp', () => {
  const r = checkContract(null)
  assert.equal(r.ok, true, 'bảng cũ không có dòng này - làm đỏ là phạt người dùng vì thứ họ không gây ra')
  assert.equal(r.level, 'nhac')
  assert.match(r.message, /ĐOÁN/)
})

test('hợp đồng: version LẠ thì DỪNG, không đoán', () => {
  const r = checkContract('parity-table v9')
  assert.equal(r.ok, false)
  assert.equal(r.level, 'error')
  assert.match(r.message, /v9/, 'phải in version đọc được')
  assert.match(r.message, /parity-table v1/, 'phải in version hỗ trợ được')
})

test('hợp đồng: đọc được dòng khai trong bảng thông tin', () => {
  const md = [
    '| | |',
    '|---|---|',
    '| Nguồn thiết kế | `x.html` |',
    `| Hợp đồng | ${CONTRACT} |`,
    '',
    HEAD,
    '| M1 | a | | 1 | làm gì đó | DONE |',
  ].join('\n')
  assert.equal(parseParity(md).contract, CONTRACT)
})

function codeDir(files) {
  const dir = mkdtempSync(join(tmpdir(), 'trace-'))
  for (const [rel, text] of Object.entries(files)) {
    const full = join(dir, rel)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, text, 'utf8')
  }
  return dir
}

test('mã truy vết: đọc được @parity trong nhiều loại file', () => {
  const dir = codeDir({
    'src/a.js': '// @parity: M1\n',
    'src/b.tsx': '{/* @parity: BEH-7 */}\n',
    'src/c.css': '/* @parity: M2 */\n',
    'src/khong-phai-code.txt': '// @parity: M99\n',
    'node_modules/x/d.js': '// @parity: M98\n',
  })
  const { codes: found, scanError, filesRead } = scanTraceCodes(dir)
  assert.equal(scanError, null)
  assert.deepEqual([...found.keys()].sort(), ['BEH-7', 'M1', 'M2'])
  assert.ok(!found.has('M99'), 'file không phải code thì không quét')
  assert.ok(!found.has('M98'), 'node_modules phải bị bỏ qua')
  /*
   * `filesRead` là thứ quyết định có in "quét 0 file" hay không, nên nó phải được neo vào một con
   * số thật. Không neo thì đổi `filesRead += 1` thành `+= 0` vẫn xanh cả bộ - và công cụ sẽ NHẮC
   * "quét 0 file" ở MỌI lượt `--trace`, còn `--trace-strict` thì đỏ trên một lượt quét hoàn toàn
   * đúng. Đỏ oan không nguy hiểm bằng xanh giả, nhưng đỏ oan là thứ khiến người ta nới phép kiểm.
   * Ba file code: a.js, b.tsx, c.css. .txt và node_modules không tính.
   */
  assert.equal(filesRead, 3, 'đếm đúng số file code đã đọc, không phải số mã tìm thấy')
})

test('mã truy vết: mã trong code mà bảng không có là LỖI', () => {
  const rows = [{ id: 'M1', status: 'DONE' }]
  const traces = new Map([['M1', [{ file: 'a.js', line: 1 }]], ['M99', [{ file: 'b.js', line: 2 }]]])
  const r = compareTrace(rows, { codes: traces, scanError: null })
  assert.deepEqual(r.orphanCodes.map((o) => o.id), ['M99'])
  assert.equal(r.untracedRows.length, 0)
})

test('mã truy vết: dòng DONE không có mã nào trong code là NHẮC', () => {
  const rows = [
    { id: 'M1', status: 'DONE' },
    { id: 'M2', status: 'DONE' },
  ]
  const r = compareTrace(rows, { codes: new Map([['M1', [{ file: 'a.js', line: 1 }]]]), scanError: null })
  assert.deepEqual(r.untracedRows.map((x) => x.id), ['M2'])
  assert.equal(r.orphanCodes.length, 0)
})

test('mã truy vết: dòng CHƯA xong thì không đòi mã', () => {
  /* TODO / BLOCKED / MISSING đều là dòng chưa có code hoàn chỉnh. Đòi mã ở đó là sinh ra tiếng ồn
     đúng lúc người ta đang làm dở - và tiếng ồn thì bị tắt. */
  const rows = [
    { id: 'M1', status: 'TODO' },
    { id: 'M2', status: 'BLOCKED' },
    { id: 'M3', status: 'MISSING' },
    { id: 'M4', status: 'DIFF' },
  ]
  const r = compareTrace(rows, { codes: new Map(), scanError: null })
  assert.equal(r.untracedRows.length, 0)
})

test('mã truy vết: id có gạch nối (BEH-12) cũng là dòng bảng hợp lệ', () => {
  /* Bảng do script sinh dùng M<n>, nhưng dự án tự đặt mã khác thì mã truy vết phải vẫn khớp -
     nếu không thì phải có hai không gian mã và một bảng ánh xạ giữa chúng. */
  const md = [HEAD, '| BEH-12 | a | | 1 | làm gì đó | DONE |'].join('\n')
  const rows = parseParity(md).rows
  assert.deepEqual(rows.map((r) => r.id), ['BEH-12'])
})

test('CLI: --trace-strict mà thiếu --trace thì thoát 2, không chạy im', () => {
  const file = writeTemp('p.md', [HEAD, '| M1 | a | | 1 | làm gì đó | DONE |'].join('\n'))
  let code = 0
  try {
    execFileSync('node', [CLI, file, '--trace-strict'], { encoding: 'utf8', stdio: 'pipe' })
  } catch (err) {
    code = err.status
  }
  assert.equal(code, 2)
})

/* ===================================================================== CLI (v0.3.0)
 *
 * VÌ SAO PHẢI CHẠY CLI THẬT, KHÔNG CHỈ GỌI HÀM:
 *
 * Một người duyệt độc lập đã gỡ HẲN dòng áp dụng hợp đồng trong `report()` - và cả bộ kiểm vẫn
 * 69/69 xanh, trong khi công cụ in "Bảng dùng được." trên một bảng khai `parity-table v9`. Bốn
 * bài kiểm hợp đồng lúc đó chỉ gọi hàm thuần `checkContract`, không bài nào đi qua đường mà
 * người dùng thật sự đi.
 *
 * Đó đúng là thứ AGENTS.md của chính repo gọi là "bài kiểm luôn xanh trông giống hệt bài kiểm
 * đang bảo vệ bạn". Mọi bài kiểm dưới đây đọc MÃ THOÁT, vì mã thoát là thứ CI đọc.
 */

function runCliFull(...args) {
  try {
    const out = execFileSync(process.execPath, [CLI, ...args], { encoding: 'utf8', stdio: 'pipe' })
    return { code: 0, out }
  } catch (err) {
    return { code: err.status ?? -1, out: String(err.stdout ?? '') + String(err.stderr ?? '') }
  }
}

const META = (contract, info = []) =>
  ['| | |', '|---|---|', '| Nguồn thiết kế | `x.html` |']
    .concat(contract === null ? [] : [`| Hợp đồng | ${contract} |`])
    .concat(info)
    .concat([''])
    .join('\n')

function table(rows, { contract = CONTRACT, deviations = '(không)', info = [] } = {}) {
  return [
    '# Bảng',
    '',
    META(contract, info),
    HEAD,
    ...rows,
    '',
    '## Danh sách lệch',
    deviations,
    '',
  ].join('\n')
}

const DONE_ROW = '| M2 | b | | 2 | làm việc gì đó rõ ràng | DONE |'
const TEST_RUN = '| Chạy kiểm | npm test · 12/12 xanh · An - 2026-12-03 |'
const MISSING_ROW = '| M1 | a | | 1 | làm việc gì đó rõ ràng | MISSING |'

test('CLI: dòng MISSING làm ĐỎ - đây là việc PHẢI SỬA, không phải lời nhắc', () => {
  /* Trước v0.3.0 nó chỉ in NHẮC rồi thoát 0, trong khi templates/parity-gate.yml khai với người
     dùng rằng cổng sẽ đỏ. Họ chép cổng về CI và nhận một cổng xanh trên màn đang thiếu hành vi. */
  const file = writeTemp('p.md', table([MISSING_ROW, DONE_ROW]))
  const r = runCliFull(file)
  assert.equal(r.code, 1, 'MISSING phải làm đỏ')
  assert.match(r.out, /LỖI\s+1 dòng MISSING/)
})

test('CLI: --allow-missing cho qua, và NÓI RA là đang bỏ qua', () => {
  const file = writeTemp('p.md', table([MISSING_ROW, DONE_ROW]))
  const r = runCliFull(file, '--allow-missing')
  assert.equal(r.code, 0)
  assert.match(r.out, /đang bỏ qua vì có --allow-missing/, 'bỏ qua thì phải nói, không được im')
})

test('CLI: hợp đồng version LẠ -> thoát 2 (lỗi định dạng), và KHÔNG in "Bảng dùng được"', () => {
  const file = writeTemp('p.md', table([DONE_ROW], { contract: 'parity-table v9' }))
  const r = runCliFull(file)
  assert.equal(r.code, 2, 'không đọc nổi định dạng phải khác với "bảng còn hở" (1)')
  assert.match(r.out, /parity-table v9/)
  assert.ok(!/Bảng dùng được/.test(r.out), 'không được kết luận gì trên định dạng chưa đọc được')
})

test('CLI: hợp đồng THIẾU khai -> vẫn thoát 0, nhưng có dòng NHẮC', () => {
  const file = writeTemp('p.md', table([DONE_ROW], { contract: null }))
  const r = runCliFull(file)
  assert.equal(r.code, 0, 'bảng viết trước v0.3.0 không được bị phạt')
  assert.match(r.out, /NHẮC.*không khai hợp đồng/s)
})

test('CLI: hợp đồng ĐÚNG -> im, không nhắc gì về hợp đồng', () => {
  const file = writeTemp('p.md', table([DONE_ROW]))
  const r = runCliFull(file)
  assert.equal(r.code, 0)
  assert.ok(!/hợp đồng/i.test(r.out), 'đúng version thì không nói gì: ' + r.out)
})

test('CLI: --trace vào thư mục KHÔNG CÓ -> ĐỎ, tuyệt đối không nói "khớp hai chiều"', () => {
  /* Quét 0 file rồi kết luận "khớp" là một khẳng định DƯƠNG dựng trên không có gì. */
  const file = writeTemp('p.md', table([DONE_ROW]))
  const r = runCliFull(file, '--trace', join(dirname(file), 'thu-muc-khong-ton-tai'))
  assert.equal(r.code, 1)
  assert.match(r.out, /không đọc được thư mục code/)
  assert.ok(!/khớp hai chiều/.test(r.out))
})

test('CLI: --trace thiếu đối số -> thoát 2, không đoán', () => {
  const file = writeTemp('p.md', table([DONE_ROW]))
  assert.equal(runCliFull(file, '--trace').code, 2)
})

test('CLI: --trace thấy mã mồ côi trong code -> ĐỎ', () => {
  const dir = mkdtempSync(join(tmpdir(), 'parity-cli-'))
  const file = join(dir, 'p.md')
  writeFileSync(file, table([DONE_ROW]), 'utf8')
  mkdirSync(join(dir, 'src'), { recursive: true })
  writeFileSync(join(dir, 'src', 'a.js'), '// @parity: M2\n// @parity: M404\n', 'utf8')

  const r = runCliFull(file, '--trace', join(dir, 'src'))
  assert.equal(r.code, 1)
  assert.match(r.out, /M404/)
})

test('CLI: --trace với bảng 0 DONE và code 0 mã -> "chưa có gì để đối chiếu", không nói "khớp"', () => {
  /* v0.3.0 in "khớp hai chiều" ở đây - đúng lô-gíc, nhưng đọc như đã đối chiếu xong. */
  const dir = mkdtempSync(join(tmpdir(), 'parity-trace-rong-'))
  mkdirSync(join(dir, 'src'), { recursive: true })
  writeFileSync(join(dir, 'src', 'a.js'), 'export const a = 1\n', 'utf8')
  const file = join(dir, 'p.md')
  writeFileSync(file, table([MISSING_ROW]), 'utf8')
  const empty = runCliFull(file, '--trace', join(dir, 'src'))
  assert.ok(!/khớp hai chiều/.test(empty.out), empty.out)
  assert.match(empty.out, /chưa có gì để đối chiếu/)
  /* Có DONE và có mã khớp: vẫn nói khớp, kèm số đếm. */
  writeFileSync(join(dir, 'src', 'a.js'), '// @parity: M2\n', 'utf8')
  writeFileSync(file, table([DONE_ROW]), 'utf8')
  assert.match(runCliFull(file, '--trace', join(dir, 'src')).out, /khớp hai chiều \(1 dòng DONE · 1 mã trong code\)/)
})

/* ============================================ hook cũng là một bên ĐỌC parity-table (v0.3.0)
 *
 * docs/interop.md khai `hooks/parity-reminder.mjs` là một bên đọc định dạng này, nhưng bản v0.3.0
 * đầu tiên của nó không hề nhìn dòng khai hợp đồng - nó đếm mọi bảng markdown có cột Trạng thái.
 * Một bảng `parity-table v2` sẽ bị đọc bằng luật v1 và cho ra con số trông hợp lý mà sai.
 *
 * Hook không import hằng số từ check-parity.mjs (lỗi lúc import thì không `try` nào bắt được, mà
 * hook phải KHÔNG BAO GIỜ chết). Vậy nên phải có bài kiểm canh hai chuỗi luôn bằng nhau.
 */
test('hai bên đọc dòng hợp đồng RA CÙNG MỘT KẾT QUẢ trên mọi cách viết bảng', () => {
  /* Bài kiểm trước chỉ so HẰNG SỐ `CONTRACT` của hai bên - đúng, nhưng hẹp hơn lời hứa. Hai bên
     vẫn trích xuất khác nhau từ cùng một bảng: script tách ô rồi so chuỗi con, hook dùng một
     regex neo đầu dòng. Hệ quả thật, một người duyệt tái hiện được:

         | **Hợp đồng** | parity-table v9 |

     script DỪNG đúng như thiết kế; hook vẫn đọc bảng đó bằng luật v1.

     Hook không import được (lỗi lúc import không `try` nào bắt được, mà hook phải không bao giờ
     chết), nên nó giữ một bản chép. Bài kiểm này là thứ duy nhất giữ hai bản không lệch. */
  const hookSrc = readFileSync(join(ROOT, 'hooks', 'parity-reminder.mjs'), 'utf8')

  const m = hookSrc.match(/const CONTRACT = '([^']+)'/)
  assert.ok(m, 'hook phải khai hằng số CONTRACT')
  assert.equal(m[1], CONTRACT, 'hai bản chép tay của hằng số đã lệch')

  /* Lấy bản chép trong hook ra chạy thật, không đọc bằng mắt. */
  const fn = hookSrc.match(/function readContractLine\(text\) \{[\s\S]*?\n\}/)
  assert.ok(fn, 'hook phải có bản chép readContractLine')
  // eslint-disable-next-line no-new-func
  const hookRead = new Function(`${fn[0]}\n;return readContractLine;`)()

  /*
   * MỘT DÒNG ĐÓNG HẲN LỚP LỖI, thay vì đóng từng điểm của nó.
   *
   * Danh sách ca ở dưới chỉ bắt được những lệch mà nó tình cờ liệt kê. Một người duyệt thử ba
   * kiểu lệch MỘT KÝ TỰ chỉ ở bản trong hook - `cells.length !== 2` thành `< 2`, và bỏ `_` khỏi
   * tập ký tự gỡ ở nhãn rồi ở giá trị - và cả ba đều lọt qua 9 ca, cả bộ vẫn xanh. Hai thân hàm
   * đang giống nhau từng byte và bài kiểm đã trích được cả hai, nên phép so văn bản là rẻ nhất
   * trong mọi cách đóng, và nó không phụ thuộc vào việc ai đó nghĩ ra đúng ca thử.
   *
   * Giữ cả hai: phép so văn bản chống LỆCH, 9 ca dưới canh HÀNH VI (một ngày nào đó hook buộc
   * phải khác script thì ca hành vi vẫn là thứ nói hai bên còn hiểu bảng giống nhau không).
   */
  const scriptSrc = readFileSync(join(ROOT, 'scripts', 'check-parity.mjs'), 'utf8')
  const scriptFn = scriptSrc.match(/export function readContractLine\(text\) \{[\s\S]*?\n\}/)
  assert.ok(scriptFn, 'script phải có readContractLine')
  assert.equal(
    fn[0],
    scriptFn[0].replace(/^export /, ''),
    'hai bản chép readContractLine đã lệch dù chỉ một ký tự.' +
      ' Chép lại y nguyên thân hàm từ scripts/check-parity.mjs sang hooks/parity-reminder.mjs.'
  )

  const CASES = [
    ['| Hợp đồng | parity-table v1 |', 'thường'],
    ['| **Hợp đồng** | parity-table v9 |', 'nhãn in đậm'],
    ['| Hợp đồng | `parity-table v1` |', 'giá trị trong dấu huyền'],
    ['   | Hợp đồng | parity-table v2 |', 'dòng thụt lề'],
    ['| hợp đồng | parity-table v1 |', 'chữ thường'],
    ['| Hợp  đồng | parity-table v1 |', 'hai dấu cách'],
    ['| Nguồn thiết kế | x.html |', 'không phải dòng hợp đồng'],
    ['| Hợp đồng ngoài | x |', 'nhãn gần giống - KHÔNG được nhận'],
    ['không có bảng nào', 'không có bảng'],
  ]

  for (const [line, name] of CASES) {
    const text = `# B\n\n${line}\n\n${HEAD}\n| M1 | a | | 1 | x | TODO |\n`
    assert.equal(
      hookRead(text),
      readContractLine(text),
      `hai bên đọc khác nhau ở ca "${name}": ${line}`
    )
  }
})

test('readContractLine nhận đúng những cách viết bảng thường gặp', () => {
  const mk = (line) => `# B\n\n${line}\n`
  assert.equal(readContractLine(mk('| Hợp đồng | parity-table v1 |')), 'parity-table v1')
  assert.equal(readContractLine(mk('| **Hợp đồng** | parity-table v9 |')), 'parity-table v9')
  assert.equal(readContractLine(mk('  | Hợp đồng | parity-table v2 |')), 'parity-table v2')
  assert.equal(readContractLine(mk('| Hợp đồng | `parity-table v1` |')), 'parity-table v1')
  assert.equal(readContractLine(mk('| Hợp đồng ngoài | x |')), null, 'nhãn gần giống không được nhận')
  assert.equal(readContractLine('không có bảng'), null)
})

test('hook BỎ QUA bảng khai version lạ, và NÓI RA là đã bỏ qua', () => {
  /* Im lặng bỏ qua còn tệ hơn đọc sai: người dùng tưởng mọi bảng đều sạch. */
  const dir = mkdtempSync(join(tmpdir(), 'hook-contract-'))
  writeFileSync(
    join(dir, 'parity-la.md'),
    ['| | |', '|---|---|', '| Hợp đồng | parity-table v9 |', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n'),
    'utf8'
  )
  const r = spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data') },
  })
  assert.equal(r.status, 0, 'hook không bao giờ được thoát khác 0')
  assert.match(r.stdout, /BỎ QUA/)
  assert.match(r.stdout, /parity-table v1/)
})

test('hook vẫn đếm bình thường bảng khai ĐÚNG version', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hook-contract-'))
  writeFileSync(
    join(dir, 'parity-dung.md'),
    ['| | |', '|---|---|', '| Hợp đồng | parity-table v1 |', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n'),
    'utf8'
  )
  const r = spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data') },
  })
  assert.equal(r.status, 0)
  assert.match(r.stdout, /Còn 1 dòng chưa xong/)
  assert.ok(!/BỎ QUA/.test(r.stdout))
})

test('hook nói LẠI khi SỐ bảng bị bỏ qua đổi, không chỉ khi tập dòng lệch đổi', () => {
  /*
   * Hook chống nhắc lại bằng một chữ ký: cùng chữ ký thì im. Bản trước băm MỖI `counts` - mà
   * bảng bị bỏ qua vì version lạ thì không vào `counts`, nên số bảng bị bỏ qua đi từ 1 lên 3 mà
   * hook vẫn im, đúng lúc có thêm hai bảng không ai đọc được.
   *
   * Bản sửa đưa `skippedVersion` vào chữ ký. Người duyệt chỉ ra rằng bản sửa ấy KHÔNG có bài kiểm
   * nào: trả chữ ký về `JSON.stringify(counts)` thì 94/94 vẫn xanh. Đây là bài kiểm đó.
   */
  const dir = mkdtempSync(join(tmpdir(), 'hook-sig-'))
  const data = join(dir, 'data')
  const la = (n) =>
    ['| | |', '|---|---|', '| Hợp đồng | parity-table v9 |', '', HEAD, `| M${n} | a | | 1 | x | TODO |`].join('\n')
  const runHook = () =>
    spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PLUGIN_DATA: data },
    })

  writeFileSync(join(dir, 'parity-1.md'), la(1), 'utf8')
  assert.match(runHook().stdout, /BỎ QUA/, 'lần đầu phải nói')

  writeFileSync(join(dir, 'parity-2.md'), la(2), 'utf8')
  writeFileSync(join(dir, 'parity-3.md'), la(3), 'utf8')
  assert.match(
    runHook().stdout,
    /BỎ QUA/,
    'số bảng bị bỏ qua đổi 1 -> 3 mà hook im nghĩa là `skippedVersion` không nằm trong chữ ký'
  )

  /* Chiều ngược lại: chống nhắc lại vẫn phải còn tác dụng, nếu không thì "sửa" này chỉ là gỡ bỏ
     chống nhắc lại - và một hook nhắc mọi lượt sẽ bị tắt trong một buổi. */
  assert.equal(runHook().stdout.trim(), '', 'không đổi gì thì phải im')
})

test('CLI: --trace vào thư mục CÓ THẬT nhưng không có file code -> KHÔNG nói "khớp"', () => {
  /* Trỏ nhầm vào build/, dist/, hay một thư mục cha sai là chuyện thường. Thư mục đọc được nên
     không có lỗi hệ thống nào, nhưng quét 0 file mà kết luận "khớp hai chiều" vẫn là một khẳng
     định dựng trên không có gì - đúng câu mà chính hàm quét đã viết trong chú thích của nó. */
  const dir = mkdtempSync(join(tmpdir(), 'parity-rong-'))
  mkdirSync(join(dir, 'rong'), { recursive: true })
  const file = join(dir, 'p.md')
  writeFileSync(file, table([DONE_ROW]), 'utf8')

  const r = runCliFull(file, '--trace', join(dir, 'rong'))
  assert.equal(r.code, 0, 'chưa bật --trace-strict thì chỉ NHẮC')
  assert.match(r.out, /NHẮC quét 0 file code/)
  assert.ok(!/khớp hai chiều/.test(r.out))

  const strict = runCliFull(file, '--trace', join(dir, 'rong'), '--trace-strict')
  assert.equal(strict.code, 1, '--trace-strict thì quét 0 file là LỖI')
  /* Thoát 1 mà trong log không có lấy một chữ "LỖI" thì người đọc log CI đi tìm chỗ hỏng ở nơi
     khác, rồi kết luận CI bị chập. Cùng khuôn với dòng MISSING ngay phía trên trong script. */
  assert.match(strict.out, /LỖI\s+quét 0 file code/, 'đỏ thì phải có chữ LỖI ở đúng dòng gây đỏ')
})

test('CLI: --trace vào thư mục CÓ file code thì KHÔNG được nói "quét 0 file"', () => {
  /* Chiều ngược lại của ca trên, và nó canh `filesRead` ở mức CLI: đổi `filesRead += 1` thành
     `+= 0` thì công cụ sẽ NHẮC "quét 0 file" trên mọi lượt quét đúng, và `--trace-strict` đỏ oan.
     Không có ca này thì chỉ một chiều được canh. */
  const dir = mkdtempSync(join(tmpdir(), 'parity-co-code-'))
  mkdirSync(join(dir, 'src'), { recursive: true })
  writeFileSync(join(dir, 'src', 'a.js'), '// @parity: M1\n', 'utf8')
  const file = join(dir, 'p.md')
  writeFileSync(file, table([DONE_ROW]), 'utf8')

  const r = runCliFull(file, '--trace', join(dir, 'src'), '--trace-strict')
  assert.ok(!/quét 0 file/.test(r.out), `quét được file thật mà vẫn kêu 0 file:\n${r.out}`)
})

/* ============================================ phát hiện từ lượt dùng thử độc lập (v0.3.0) */

test('CLI: sai hợp đồng thì KHÔNG in con số nào đọc bằng luật cũ', () => {
  /* Bản trước in "N dòng: DONE 0 · MISSING 0 …" rồi mới báo LỖI hợp đồng - đưa ra màn hình đúng
     thứ con số mà câu báo lỗi ngay dưới nói là "trông đúng mà sai". */
  const file = writeTemp('p.md', table([DONE_ROW], { contract: 'parity-table v9' }))
  const r = runCliFull(file)
  assert.equal(r.code, 2)
  assert.match(r.out, /LỖI\s+hợp đồng file/)
  assert.doesNotMatch(r.out, /dòng: DONE/, `vẫn in thống kê đọc bằng luật v1:\n${r.out}`)
})

const HEAD_GHI_CHU =
  '| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái | Ghi chú |\n|---|---|---|---|---|---|---|'

test('đọc cột theo TÊN: thêm cột "Ghi chú" vào CUỐI vẫn đọc đúng trạng thái', () => {
  /*
   * Bản trước chỉ nhận bảng khi ô CUỐI của hàng tiêu đề là "Trạng thái". Thêm một cột vào cuối thì
   * cả bảng bị bỏ qua - trong khi hook đọc theo tên và vẫn đếm bảng đó. Hai bên đọc cùng một file
   * mà hiểu khác nhau. `references/existing-screen.md` đã cảnh báo đúng chuyện này mà không ai chặn.
   */
  const text = [
    '# B', '', META(CONTRACT), HEAD_GHI_CHU,
    '| M1 | a | | 1 | làm việc gì đó rõ ràng | MISSING | hỏi lại bên thiết kế |',
    '| M2 | b | | 2 | làm việc khác rõ ràng | DONE | |',
    '', '## Danh sách lệch', '(không)', '',
  ].join('\n')
  const r = parseParity(text)
  assert.equal(r.rows.length, 2, 'bảng có cột thêm ở cuối vẫn phải được đọc')
  assert.equal(r.counts.MISSING, 1)
  assert.equal(r.counts.DONE, 1)
  assert.equal(r.rows[0].behaviour, 'làm việc gì đó rõ ràng', 'hành vi lấy theo tên cột, không phải ô áp chót')
})

test('đọc cột theo TÊN: chèn cột GIỮA "Hành vi" và "Trạng thái" không làm lệch hành vi', () => {
  const head =
    '| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Người làm | Trạng thái |\n|---|---|---|---|---|---|---|'
  const text = ['# B', '', META(CONTRACT), head, '| M1 | a | | 1 | làm việc gì đó rõ ràng | An | DONE |', ''].join('\n')
  const r = parseParity(text)
  assert.equal(r.rows[0].status, 'DONE')
  assert.equal(r.rows[0].behaviour, 'làm việc gì đó rõ ràng', 'đọc theo vị trí sẽ lấy nhầm cột "Người làm"')
})

test('một DÒNG dữ liệu có chữ "Trạng thái" ở cột Mục KHÔNG bị đọc nhầm thành hàng tiêu đề', () => {
  /* Đọc theo tên thì phải chặn chiều ngược lại: màn nào cũng có thể có một ô tên là "Trạng thái". */
  const text = table([
    '| M1 | Ô lọc Trạng thái | | 1 | lọc theo trạng thái đơn | DONE |',
    '| M2 | b | | 2 | làm việc khác rõ ràng | TODO |',
  ])
  const r = parseParity(text)
  assert.equal(r.rows.length, 2, 'dòng M1 bị nuốt vì bị coi là hàng tiêu đề')
  assert.equal(r.counts.DONE, 1)
})

test('script và hook đếm CÙNG một số dòng chưa xong trên bảng có cột thêm ở cuối', () => {
  /* Phép kiểm chống lệch giữa hai bên đọc - đúng thứ hợp đồng file tồn tại để bảo đảm. */
  const dir = mkdtempSync(join(tmpdir(), 'hook-cot-'))
  const text = [
    '# B', '', META(CONTRACT), HEAD_GHI_CHU,
    '| M1 | a | | 1 | làm việc gì đó rõ ràng | MISSING | x |',
    '| M2 | b | | 2 | làm việc khác rõ ràng | TODO | |',
    '| M3 | c | | 3 | làm việc thứ ba rõ ràng | DONE | |',
    '',
  ].join('\n')
  writeFileSync(join(dir, 'parity-cot.md'), text, 'utf8')
  const scriptCount = parseParity(text).rows.filter((x) => x.status !== 'DONE').length
  const hook = spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data') },
  })
  const m = hook.stdout.match(/Còn (\d+) dòng chưa xong/)
  assert.ok(m, `hook không đếm bảng này:\n${hook.stdout}`)
  assert.equal(Number(m[1]), scriptCount, 'hook và script đếm khác nhau trên cùng một bảng')
})

test('mã dòng sai khuôn TRONG bảng dòng là LỖI, không bị bỏ qua im lặng', () => {
  /* Một người dùng thử chèn `M4b` giữa M4 và M5 để thêm một dòng bộ dò sót. Bảng 34 dòng thành 33
     trong mắt script - không đếm, không báo - trong khi hook vẫn đếm dòng đó. Dòng bị nuốt là
     dòng không ai canh nữa. */
  const text = table([
    '| M1 | a | | 1 | làm việc gì đó rõ ràng | DONE |',
    '| M4b | b | | 2 | làm việc khác rõ ràng | TODO |',
  ])
  const r = parseParity(text)
  const bad = r.issues.find((i) => i.id === 'M4b')
  assert.ok(bad, 'dòng M4b phải sinh một lỗi, không được biến mất')
  assert.equal(bad.level, 'error')
  assert.match(bad.message, /KHÔNG được đếm/)
  assert.match(bad.message, /M2/, 'phải gợi ý số tiếp theo thay vì hậu tố')

  const file = writeTemp('p.md', text)
  assert.equal(runCliFull(file, '--allow-todo').code, 1, 'mã sai khuôn phải làm CLI đỏ')
})

test('ngoài bảng dòng, dòng bảng có ô đầu không phải mã vẫn bỏ qua như cũ', () => {
  /* Chiều ngược lại: bảng thông tin, bảng phụ không có cột Trạng thái - không được thành lỗi oan. */
  const text = table([DONE_ROW]).replace('# Bảng', '# Bảng\n\n| Ghi chú | Nội dung |\n|---|---|\n| bất kỳ | x |')
  const r = parseParity(text)
  assert.ok(!r.issues.some((i) => /không đúng khuôn/.test(i.message)), JSON.stringify(r.issues))
})

test('hook: phiên MỚI được nghe lại một lần, cùng phiên thì im khi không đổi gì', () => {
  /* Trong `claude -p` câu nhắc của hook Stop không tới người dùng mà chữ ký vẫn được ghi là "đã
     nói" - một người dùng thử độc lập thấy câu nhắc bị tiêu mất cho phiên tương tác sau. Chống
     nhắc lặp nay theo chữ ký + `session_id` (trường chung mọi hook nhận trên stdin). */
  const dir = mkdtempSync(join(tmpdir(), 'hook-phien-'))
  writeFileSync(
    join(dir, 'parity-x.md'),
    ['| | |', '|---|---|', '| Hợp đồng | parity-table v1 |', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n'),
    'utf8'
  )
  const data = join(dir, 'data')
  const runAs = (session) =>
    spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
      cwd: dir,
      encoding: 'utf8',
      input: JSON.stringify({ session_id: session, hook_event_name: 'Stop' }),
      env: { ...process.env, CLAUDE_PLUGIN_DATA: data },
    })
  assert.match(runAs('phien-p').stdout, /Còn 1 dòng/, 'phiên đầu (ví dụ một lượt -p) phải nói')
  assert.equal(runAs('phien-p').stdout.trim(), '', 'cùng phiên, không đổi gì thì im')
  assert.match(runAs('phien-tuong-tac').stdout, /Còn 1 dòng/, 'phiên mới phải được nghe lại')
  const bad = spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    input: 'không phải JSON',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data2') },
  })
  assert.equal(bad.status, 0, 'stdin hỏng không được làm hook chết')
})

test('hook: câu báo bỏ qua bảng nêu TÊN FILE và VERSION đọc được', () => {
  /* `docs/interop.md` đòi in version đọc được và version hỗ trợ. Bản trước chỉ nói "1 bảng bị BỎ
     QUA" - người dùng có nhiều bảng không biết bảng nào, khai gì. */
  const dir = mkdtempSync(join(tmpdir(), 'hook-ver-'))
  writeFileSync(
    join(dir, 'parity-la.md'),
    ['| | |', '|---|---|', '| Hợp đồng | parity-table v7 |', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n'),
    'utf8'
  )
  const r = spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data') },
  })
  assert.match(r.stdout, /parity-la\.md/)
  assert.match(r.stdout, /parity-table v7/)
  assert.match(r.stdout, /parity-table v1/)
})

test('CLI: ba mã thoát không gộp - 0 dùng được · 1 còn hở · 2 lỗi file; nhiều file lấy mã nặng nhất', () => {
  /* Bản trước trả 1 cho mọi thứ, trong khi tài liệu hứa 2 cho lỗi file - CI không phân biệt được
     "không đọc nổi định dạng" với "còn dòng TODO". Một người dùng thử độc lập chỉ ra. */
  const ok = writeTemp('ok.md', table([DONE_ROW]))
  const gap = writeTemp('gap.md', table([MISSING_ROW]))
  const bad = writeTemp('bad.md', table([DONE_ROW], { contract: 'parity-table v9' }))
  assert.equal(runCliFull(ok).code, 0)
  assert.equal(runCliFull(gap).code, 1)
  assert.equal(runCliFull(bad).code, 2)
  assert.equal(runCliFull(join(dirname(ok), 'khong-co.md')).code, 2, 'file không mở được')
  assert.equal(runCliFull(gap, bad).code, 2, 'nhiều file: lấy mã nặng nhất')
  assert.equal(runCliFull(ok, gap).code, 1)
})

/* ============================================ người duyệt: điều kiện vào Pha 2 */

test('readReviewer + isReviewed: đọc dòng Người duyệt, và nhận ra mọi cách viết "chưa duyệt"', async () => {
  /* Skill `convert` chỉ cho dựng khi bảng đã được duyệt, nhưng trước đây không có chỗ nào ghi việc
     duyệt - một người dùng thử bị chặn và phải tự đặt ra một dòng. */
  const { readReviewer, isReviewed } = await import('../scripts/check-parity.mjs')
  const mk = (v) => `| | |\n|---|---|\n| Người duyệt | ${v} |\n`
  assert.equal(readReviewer(mk('An - 2026-12-03')), 'An - 2026-12-03')
  assert.equal(readReviewer('| **Người duyệt** | `Bình` |'), 'Bình')
  assert.equal(readReviewer('không có dòng nào'), null)
  for (const v of ['(chưa duyệt)', 'chưa', '(chưa duyệt) - ghi <tên> - <ngày> khi đã duyệt', '-', '—', 'TODO', '']) {
    assert.equal(isReviewed(v), false, `"${v}" phải là CHƯA duyệt`)
  }
  for (const v of ['An - 2026-12-03', 'Chương - 2026-12-03']) {
    assert.equal(isReviewed(v), true, `"${v}" phải là ĐÃ duyệt - tên bắt đầu bằng "Ch" không được nhầm với "chưa"`)
  }
  assert.equal(isReviewed(null), false)
})

test('CLI --require-review: chưa duyệt thì ĐỎ, có người duyệt thì qua; không có cờ thì chỉ in ra', () => {
  const base = table([DONE_ROW])
  const none = writeTemp('none.md', base)
  const pending = writeTemp('pending.md', base.replace('| Hợp đồng |', '| Người duyệt | (chưa duyệt) |\n| Hợp đồng |'))
  const done = writeTemp('done.md', base.replace('| Hợp đồng |', '| Người duyệt | An - 2026-12-03 |\n| Hợp đồng |'))

  assert.equal(runCliFull(none, '--require-review').code, 1)
  assert.match(runCliFull(none, '--require-review').out, /chưa có dòng \| Người duyệt/)
  assert.equal(runCliFull(pending, '--require-review').code, 1)
  assert.match(runCliFull(pending, '--require-review').out, /chưa được duyệt/)
  assert.equal(runCliFull(done, '--require-review').code, 0)

  const plain = runCliFull(pending)
  assert.equal(plain.code, 0, 'không có cờ thì bảng chưa duyệt vẫn dùng được ở Pha 1')
  assert.match(plain.out, /Người duyệt: \(chưa duyệt\)/)
})

test('bảng scan vừa sinh có sẵn dòng Người duyệt "(chưa duyệt)", và --require-review chặn nó', async () => {
  const { scanDesign, toMarkdown } = await import('../scripts/scan-design.mjs')
  const html = readFileSync(join(ROOT, 'examples', 'expense-claim', 'design', 'expense-claim.html'), 'utf8')
  const md = toMarkdown(scanDesign(html), 'x.html')
  assert.match(md, /\| Người duyệt \| \(chưa duyệt\) \|/)
  const file = writeTemp('fresh.md', md)
  assert.equal(runCliFull(file, '--allow-todo', '--require-review').code, 1)
})

test('mã truy vết: một chú thích mang NHIỀU mã thì đọc đủ mọi mã', async () => {
  /* `convert` tự viết `// @parity: M5, M18, M19`. Bản trước chỉ đọc mã đầu, nên `--trace` báo
     M18, M19 "không có mã nào trong code" dù chúng nằm ngay đó - một người dùng thử tìm ra. */
  const { parseTraceIds } = await import('../scripts/check-parity.mjs')
  assert.deepEqual(parseTraceIds('// @parity: M5, M18,M19'), ['M5', 'M18', 'M19'])
  assert.deepEqual(parseTraceIds('{/* @parity: BEH-7 */}'), ['BEH-7'])
  assert.deepEqual(parseTraceIds('không có mã'), [])

  const dir = codeDir({ 'src/c.js': '// @parity: M5, M18, M19\nexport const c = 1\n' })
  const { codes } = scanTraceCodes(dir)
  assert.deepEqual([...codes.keys()].sort(), ['M18', 'M19', 'M5'])
})

test('bảng 0 DONE: cổng mặc định vẫn qua nhưng NÓI RA (kể cả --quiet); --require-done thì ĐỎ', () => {
  /* Một người dùng thử: bảng 0 DONE / 33 BLOCKED cho ra "Bảng dùng được", thoát 0, không một lời -
     người chép parity-gate.yml vào CI thấy xanh trên một màn chưa có dòng nào được đối chiếu. */
  const BLOCKED_ROW = '| M3 | c | | 3 | làm việc thứ ba rõ ràng | BLOCKED |'
  const deviations = '| Mã | Lý do | Xử lý |\n|---|---|---|\n| M3 | chờ chạy kiểm | npm test |'
  const file = writeTemp('blocked.md', table([BLOCKED_ROW], { deviations }))
  const plain = runCliFull(file, '--quiet')
  assert.equal(plain.code, 0, 'cổng mặc định không chặn BLOCKED - quyết định có chủ ý, ghi trong parity-gate.yml')
  assert.match(plain.out, /chưa có dòng nào DONE/, '--quiet là đường CI: không được nuốt lời nhắc này')

  const strict = runCliFull(file, '--require-done')
  assert.equal(strict.code, 1)
  assert.match(strict.out, /--require-done: còn 1 dòng chưa DONE/)

  const done = writeTemp('done.md', table([DONE_ROW], { info: [TEST_RUN] }))
  assert.equal(runCliFull(done, '--require-done').code, 0)
  assert.doesNotMatch(runCliFull(done).out, /chưa có dòng nào DONE/, 'có dòng DONE thì không nhắc')
})

/* ------------------------------------------- DONE phải có dấu đã chạy kiểm (hội đồng m1, P1 / V4) */

test('DONE mà chưa ghi | Chạy kiểm |: NHẮC ở cổng mặc định, LỖI dưới --require-done', () => {
  /* Lượt dùng thử 5: người dùng chạy bộ kiểm 48/48 rồi đổi 13 dòng sang DONE; `review` không chạy lại
     được nên hạ cả 13 về TODO và ghi "chưa từng chạy kiểm". Gốc: bảng không có chỗ ghi đã chạy, nên
     chữ DONE trần là bằng chứng duy nhất - và cổng mạnh nhất cũng tin nó. */
  const bare = writeTemp('bare.md', table([DONE_ROW]))
  const plain = runCliFull(bare, '--quiet')
  assert.equal(plain.code, 0, 'cổng mặc định không đổi hành vi - chỉ nói ra')
  assert.match(plain.out, /NHẮC 1 dòng DONE nhưng bảng thông tin chưa ghi đã chạy kiểm/, '--quiet cũng phải in')

  const strict = runCliFull(bare, '--require-done')
  assert.equal(strict.code, 1, 'cổng "màn xong" không được tin chữ DONE trần')
  assert.match(strict.out, /LỖI\s+1 dòng DONE nhưng bảng thông tin chưa ghi đã chạy kiểm/)

  for (const placeholder of ['(chưa chạy)', '(chưa chạy) - ghi `<lệnh> · <kết quả>` sau khi CHẠY', '-', 'TODO', '']) {
    const f = writeTemp('ph.md', table([DONE_ROW], { info: [`| Chạy kiểm | ${placeholder} |`] }))
    assert.equal(runCliFull(f, '--require-done').code, 1, `"${placeholder}" là chỗ trống, không phải bằng chứng`)
  }

  const filled = writeTemp('filled.md', table([DONE_ROW], { info: [TEST_RUN] }))
  assert.equal(runCliFull(filled, '--require-done').code, 0)
  assert.doesNotMatch(runCliFull(filled).out, /chưa ghi đã chạy kiểm/)
})

test('readTestRun đọc đúng dòng | Chạy kiểm |, kể cả khi in đậm, và trả null khi không có', () => {
  assert.equal(readTestRun(table([DONE_ROW], { info: [TEST_RUN] })), 'npm test · 12/12 xanh · An - 2026-12-03')
  assert.equal(readTestRun(table([DONE_ROW], { info: ['| **Chạy kiểm** | x · y |'] })), 'x · y')
  assert.equal(readTestRun(table([DONE_ROW])), null)
})

test('dòng DONE vẫn còn ở Danh sách lệch: NHẮC - danh sách đã cũ', () => {
  /* Lượt dùng thử 5: sau khi đổi sang DONE, Danh sách lệch vẫn ghi 13 dòng "chờ chạy kiểm"; lệnh kế
     tiếp đọc danh sách đó như sự thật. */
  const deviations = '| Mã | Lý do | Xử lý |\n|---|---|---|\n| M2 | chờ chạy kiểm | npm test |'
  const f = writeTemp('stale.md', table([DONE_ROW], { deviations, info: [TEST_RUN] }))
  const r = runCliFull(f)
  assert.equal(r.code, 0, 'chỉ nhắc, không chặn')
  assert.match(r.out, /NHẮC 1 dòng DONE vẫn còn ở Danh sách lệch: M2/)
  assert.doesNotMatch(runCliFull(writeTemp('ok.md', table([DONE_ROW], { info: [TEST_RUN] }))).out, /vẫn còn ở Danh sách lệch/)
})

/* -------------------------------------- DIFF không tự động là xong (hội đồng m1, P4) */

test('--require-done: DIFF KHÔNG qua cổng trừ khi có --allow-diff', () => {
  /* Hội đồng dựng được một màn bỏ hẳn bước hỏi lại trước khi xoá, người dựng đánh DIFF kèm lý do
     ngụy biện, và `--require-done` vẫn thoát 0 - vì DIFF được tính là xong, mà chính người dựng là
     người đánh DIFF. */
  const DIFF_ROW = '| M3 | c | | 3 | hỏi lại trước khi xoá | DIFF |'
  const deviations = '| Mã | Lý do | Xử lý |\n|---|---|---|\n| M3 | bỏ hỏi lại cho gọn | không |'
  const f = writeTemp('diff.md', table([DONE_ROW, DIFF_ROW], { deviations, info: [TEST_RUN] }))

  const strict = runCliFull(f, '--require-done')
  assert.equal(strict.code, 1, 'DIFF tự đánh không được làm cổng "màn xong" xanh')
  assert.match(strict.out, /còn 1 dòng chưa DONE .*DIFF 1/)
  assert.match(strict.out, /--allow-diff/, 'câu báo phải chỉ đường cho trường hợp DIFF đã có người quyết')

  assert.equal(runCliFull(f, '--require-done', '--allow-diff').code, 0)
  assert.equal(runCliFull(f).code, 0, 'cổng mặc định không đổi: DIFF có mặt ở Danh sách lệch là hợp lệ')
})

test('--allow-diff đứng một mình là lỗi đối số (thoát 2) - cờ không được vô tác dụng im lặng', () => {
  const f = writeTemp('d.md', table([DONE_ROW], { info: [TEST_RUN] }))
  const r = runCliFull(f, '--allow-diff')
  assert.equal(r.code, 2)
  assert.match(r.out, /--allow-diff chỉ có nghĩa khi đi kèm --require-done/)
})

/* ------------------------- kiểm độc lập sau hội đồng m1: các đường xanh giả còn lại (ADR 0004) */

test('--require-done: dòng Chạy kiểm phải ĐÚNG khuôn và tự nói là xanh', () => {
  /* Người kiểm độc lập cho cổng thoát 0 với chính chuỗi mẫu, với N/A / TBD / ..., và với lời ghi tự
     nói là hỏng. Dòng này là lời khai - nhưng lời khai "đỏ" không được đọc thành "đã chạy xanh". */
  const bad = [
    '<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>',
    'N/A', 'TBD', '...', '–', '?', 'x', 'không', '[chưa chạy]', 'TODO - chạy sau',
    'npm test · 3/48 ĐỎ · An - 2026-12-03',
    'npm test · 45/48 · An - 2026-12-03',
    'npm test · không chạy được (bị từ chối quyền) · An - 2026-12-03',
    'npm test · xanh · An',
    'npm test · xanh',
    'npm test · <kết quả> · An - 2026-12-03',
  ]
  for (const v of bad) {
    const f = writeTemp('tr.md', table([DONE_ROW], { info: [`| Chạy kiểm | ${v} |`] }))
    const r = runCliFull(f, '--require-done')
    assert.equal(r.code, 1, `"${v}" không phải dấu đã chạy xanh mà cổng vẫn qua`)
  }
  const good = [
    TEST_RUN,
    '| Chạy kiểm | node --test · 126 pass, 0 fail · An - 2026-12-03 |',
    '| Chạy kiểm | pytest · 30 passed · Bình - 2026-12-03 |',
  ]
  for (const row of good) {
    const f = writeTemp('ok.md', table([DONE_ROW], { info: [row] }))
    assert.equal(runCliFull(f, '--require-done').code, 0, `${row} là lời ghi hợp lệ`)
  }
})

test('dòng Chạy kiểm chỉ được đọc ở bảng thông tin đầu file - không trong khối code, chú thích, mục sau', () => {
  const run = 'npm test · 12/12 xanh · An - 2026-12-03'
  for (const where of [
    (t) => t + '\n```\n| Chạy kiểm | ' + run + ' |\n```\n',
    (t) => t + '\n<!--\n| Chạy kiểm | ' + run + ' |\n-->\n',
    (t) => t + '\n## Ghi chú\n\n| Chạy kiểm | ' + run + ' |\n',
  ]) {
    assert.equal(readTestRun(where(table([DONE_ROW]))), null)
  }
  assert.equal(readTestRun(table([DONE_ROW], { info: [TEST_RUN] })), 'npm test · 12/12 xanh · An - 2026-12-03')
})

test('dòng có mã + trạng thái mà không thuộc bảng nào có cột Trạng thái: LỖI, không bỏ qua im lặng', () => {
  /* Người kiểm độc lập: một dòng trống giữa bảng, hoặc bảng thứ hai đặt cột là "Status", và cổng xanh
     trên một dòng TODO không ai đếm. */
  const TODO_ROW = '| M9 | x | | 9 | làm việc thứ chín | TODO |'
  const afterBlank = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', TODO_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')
  const status = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', '## Phần hai', '',
    '| # | Mục | Chi tiết | Dòng | Hành vi | Status |', '|---|---|---|---|---|---|', TODO_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')
  for (const [name, text] of [['blank.md', afterBlank], ['status.md', status]]) {
    const r = runCliFull(writeTemp(name, text))
    assert.equal(r.code, 1, `${name}: dòng TODO bị bỏ qua mà cổng vẫn xanh`)
    assert.match(r.out, /LỖI\s+M9 .*không thuộc bảng nào có cột "Trạng thái"/)
  }
})

test('nội dung khối code là ví dụ: không đổi mục, không thành dòng bảng', () => {
  const fenced = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', '```', '## Danh sách lệch',
    '| M7 | x | | 7 | y | TODO |', '```', '', '## Danh sách lệch', '(không)', ''].join('\n')
  const r = parseParity(fenced)
  assert.deepEqual(r.rows.map((x) => x.id), ['M2'])
  assert.deepEqual(r.issues, [])
})

/* ------------------------- kiểm độc lập lần 2: khối code, dòng bị bỏ qua, lời ghi chạy kiểm (ADR 0004) */

const TODO9 = '| M9 | x | | 9 | làm việc thứ chín | TODO |'
const doc = (...body) => ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', ...body, '', '## Danh sách lệch', '(không)', ''].join('\n')

test('khối code nhận đúng luật CommonMark - một fence lạ nhịp không được giấu dòng TODO phía sau', () => {
  const cases = {
    'tilde-trong-backtick': doc('```', '~~~', '```', '', '## (b)', '', HEAD, TODO9),
    'fence-4-chua-3': doc('````', '```', '````', '', '## (b)', '', HEAD, TODO9),
    'backtick-noi-dong': doc('```npm test``` là lệnh chạy', '', '## (b)', '', HEAD, TODO9),
  }
  for (const [name, text] of Object.entries(cases)) {
    const r = runCliFull(writeTemp(`${name}.md`, text), '--require-done')
    assert.equal(r.code, 1, `${name}: dòng TODO sau khối code bị giấu`)
    assert.match(r.out, /còn 1 dòng TODO: M9/)
  }
})

test('bảng VÍ DỤ trong khối code không được đếm như bảng thật', () => {
  const text = doc('```markdown', HEAD, TODO9, '```')
  const r = parseParity(text)
  assert.deepEqual(r.rows.map((x) => x.id), ['M2'], 'dòng trong khối ví dụ bị đếm như dòng thật')
  assert.equal(runCliFull(writeTemp('vidu.md', text), '--require-done').code, 0)
})

test('dòng bảng thiếu | ở đầu, tiêu đề nhắc "Danh sách lệch", tiêu đề trong <!-- -->: dòng TODO vẫn được đếm', () => {
  const cases = {
    'thieu-pipe': doc('## (b)', '', HEAD, 'M9 | x | | 9 | làm việc thứ chín | TODO'),
    'tieu-de-nhac': doc('## (b) Nút - lệch thì ghi vào Danh sách lệch', '', HEAD, TODO9),
    /* Tiêu đề trong chú thích phải là tiêu đề CUỐI trước bảng - có một tiêu đề thật sau nó thì mục bị đặt
       lại và bài này không còn phân biệt được gì. */
    'tieu-de-trong-chu-thich': doc('## (b)', '', '<!--', '## Danh sách lệch', '-->', '', HEAD, TODO9),
  }
  for (const [name, text] of Object.entries(cases)) {
    assert.equal(runCliFull(writeTemp(`${name}.md`, text), '--require-done').code, 1, `${name}: dòng TODO không được đếm`)
  }
})

test('bảng có hai cột "Trạng thái…" là LỖI; dấu gạch đứng thoát trong ô không làm lệch cột', () => {
  const two = doc('## (b)', '', '| # | Mục | Trạng thái cũ | Dòng | Hành vi | Trạng thái |', '|---|---|---|---|---|---|', '| M9 | x | DONE | 9 | y | TODO |')
  assert.match(runCliFull(writeTemp('two.md', two)).out, /HAI cột tên "Trạng thái…"/)
  const esc = doc('## (b)', '', HEAD, '| M9 | x | | 9 | bấm ' + String.fromCharCode(92) + '| DONE | TODO |')
  assert.deepEqual(parseParity(esc).rows.map((x) => `${x.id}:${x.status}`), ['M2:DONE', 'M9:TODO'])
})

test('hook giữ bản chép Y HỆT fenceStep của script - hai bên đếm như nhau', () => {
  const hook = readFileSync(join(ROOT, 'hooks', 'parity-reminder.mjs'), 'utf8').replaceAll('\r\n', '\n')
  assert.ok(hook.includes(fenceStep.toString()), 'hook và check-parity nhận khối code khác nhau')
})

test('lời ghi chạy kiểm: khuôn xác định - lời ghi xanh của các bộ kiểm phổ biến được nhận, lời ghi hỏng bị từ chối', () => {
  const at = (r) => `cmd · ${r} · An - 2026-12-03`
  const green = [
    'pass 48, fail 0', 'Tests run: 48, Failures: 0, Errors: 0, Skipped: 0', '48 examples, 0 failures',
    '100% tests passed, 0 tests failed out of 48', 'all green (no failures)', 'xanh hết, không có test nào đỏ',
    '46 passed, 2 skipped', '40 passed, 2 xfailed', 'ok example.com/pkg 0.12s', 'BUILD SUCCESS', '48/48 xanh, không lỗi',
  ]
  for (const r of green) assert.equal(testRunProblem(at(r)), null, `lời ghi xanh bị từ chối oan: ${r}`)
  const red = [
    '45 qua, 3 hỏng', 'pass 40, cancelled 8', 'exit 1', 'timed out', '45 passed, 3 broken', 'Tests run: 48, Failures: 2',
    'không pass', 'chưa xanh hết', '3/48 ĐỎ', 'không chạy được', 'Tests run: 48',
  ]
  for (const r of red) assert.notEqual(testRunProblem(at(r)), null, `lời ghi hỏng được nhận là xanh: ${r}`)
  assert.notEqual(testRunProblem('npm test · xanh · 3/48 ĐỎ · An - 2026-12-03'), null, 'phần thứ ba cũng phải được soát')
})

/* ------------------------- so với bản cũ: chú thích HTML nội dòng, khối không đóng (ADR 0004, bổ sung 2) */

test('chú thích HTML NỘI DÒNG không làm mất dòng - chỉ <!-- đứng đầu dòng mới mở khối', () => {
  /* Người kiểm so với bản cũ: một ô có `<!-- hỏi lại -->`, hay `<!--` trong mô tả HTML của bản thiết kế,
     làm cả dòng TODO biến mất và cổng thoát 0. */
  const cases = {
    'o-co-chu-thich': doc('## (b)', '', HEAD, '| M9 | nút <!-- hỏi lại --> | | 9 | làm việc thứ chín | TODO |'),
    'o-co-mo-khong-dong': doc('## (b)', '', HEAD, '| M8 | thẻ `<!--` | | 8 | làm việc thứ tám | DONE |', TODO9),
    'tieu-de-co-chu-thich': doc('## Danh sách lệch', '(không)', '', '## (c) Bảng <!-- ghi chú -->', '', HEAD, TODO9),
  }
  for (const [name, text] of Object.entries(cases)) {
    assert.equal(runCliFull(writeTemp(`${name}.md`, text)).code, 1, `${name}: dòng TODO biến mất`)
  }
})

test('khối code hoặc <!-- mở mà không đóng tới hết file là LỖI; dòng bảng bị giấu trong khối thì NHẮC', () => {
  for (const [name, text] of [
    ['fence-khong-dong', doc('## (b)', '', '```', HEAD, TODO9)],
    ['fence-4-dong-3', doc('````', 'x', '```', '', '## (b)', '', HEAD, TODO9)],
    ['dong-gach-nga', doc('~~~~~~~~', '', '## (b)', '', HEAD, TODO9)],
    ['chu-thich-khong-dong', doc('<!-- nháp', '', '## (b)', '', HEAD, TODO9)],
  ]) {
    const r = runCliFull(writeTemp(`${name}.md`, text))
    assert.notEqual(r.code, 0, `${name}: phần bị giấu tới hết file mà cổng vẫn qua`)
    assert.match(r.out, /mở ở đây mà không (đóng|có -->) tới hết file/, name)
  }
  const ex = runCliFull(writeTemp('vi-du.md', doc('```', TODO9, '```')))
  assert.match(ex.out, /NHẮC 1 dòng giống dòng bảng nằm trong khối code/)
})

test('tiêu đề Danh sách lệch in đậm, hoặc có tiền tố "…:", vẫn được nhận', () => {
  const DIFF_ROW = '| M3 | c | | 3 | hỏi lại trước khi xoá | DIFF |'
  for (const h of ['## **Danh sách lệch**', '## Phụ lục: Danh sách lệch']) {
    const text = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, DIFF_ROW, '', h, '| M3 | bỏ hỏi lại | chờ |', ''].join('\n')
    assert.equal(runCliFull(writeTemp('h.md', text)).code, 0, `${h}: mục lệch không được nhận`)
  }
})

test('hook giữ bản chép Y HỆT commentStep của script', () => {
  const hook = readFileSync(join(ROOT, 'hooks', 'parity-reminder.mjs'), 'utf8').replaceAll('\r\n', '\n')
  assert.ok(hook.includes(commentStep.toString()), 'hook và check-parity nhận chú thích HTML khác nhau')
})

/* ------------------------------------------------- lượt kiểm cuối (N2, N3) */

test('N2: bảng có cột Trạng thái nằm DƯỚI "## Danh sách lệch" vẫn được đếm; bảng lệch ghi chữ tự do thì không lỗi oan', () => {
  const underDiff = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', '## Danh sách lệch', '',
    'Các dòng thêm khi soát:', '', HEAD, TODO9, ''].join('\n')
  const r = runCliFull(writeTemp('under.md', underDiff), '--require-done')
  assert.equal(r.code, 1, 'dòng TODO dưới mục Danh sách lệch không được đếm')
  assert.match(r.out, /còn 1 dòng TODO: M9/)
  const DIFF_ROW = '| M3 | c | | 3 | hỏi lại trước khi xoá | DIFF |'
  const freeText = ['# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, DIFF_ROW, '', '## Danh sách lệch', '',
    '| # | Lệch chỗ nào | Trạng thái |', '|---|---|---|', '| M3 | bỏ hỏi lại | chờ khách trả lời |',
    '| M7 | chữ thiết kế chưa chốt | đang hỏi |', ''].join('\n')
  assert.equal(runCliFull(writeTemp('free.md', freeText)).code, 0, 'bảng lệch có cột Trạng thái chữ tự do bị đỏ oan')
})

test('N3: lời ghi tự nói không xanh / không chạy bài nào đều bị từ chối', () => {
  const at = (r) => `cmd · ${r} · An - 2026-12-04`
  const red = [
    'bỏ qua', 'pass 0, fail 0', '0 passed', '0/0 xanh', 'Tests run: 0', "didn't pass", "isn't green", 'không hề xanh',
    'chẳng xanh', '46 of 48 passed', '3 bài trượt, còn lại pass', 'crashed, ok', '1 passed, 47 not run', 'bypass', 'hook',
  ]
  for (const r of red) assert.notEqual(testRunProblem(at(r)), null, `lời ghi hỏng được nhận là xanh: ${r}`)
  for (const r of ['48 passed, 2 bỏ qua', 'BUILD SUCCESSFUL', 'OK (48 tests, 120 assertions)']) {
    assert.equal(testRunProblem(at(r)), null, `lời ghi xanh bị từ chối oan: ${r}`)
  }
})

test('dòng Chạy kiểm: phải có tên, ngày có thật, và chỉ MỘT dòng (v0.3.0 nhận cả ba)', () => {
  const bad = {
    'npm test · 12/12 xanh · - 2026-12-03': 'thiếu tên',
    'npm test · 12/12 xanh · 2026-12-03': 'chỉ có ngày',
    'npm test · 12/12 xanh · An - 2026-99-99': 'tháng 99',
    'npm test · 12/12 xanh · An - 2026-02-30': '30 tháng 2',
    'npm test · 12/12 xanh · An - 2026-12-03 (sửa lại)': 'đuôi lạ sau ngày',
  }
  for (const [v, why] of Object.entries(bad)) assert.notEqual(testRunProblem(v), null, `${why}: ${v}`)
  for (const v of ['npm test · 12/12 xanh · Bình An - 2028-02-29', 'npm test · 12/12 xanh · ci-bot – 2026-12-03']) {
    assert.equal(testRunProblem(v), null, `lời ghi đúng bị từ chối oan: ${v}`)
  }
  /* Hai dòng: dòng cũ xanh đứng trên, dòng mới đỏ đứng dưới - bản cũ lấy dòng đầu và cho qua cổng. */
  const two = table([DONE_ROW], { info: [TEST_RUN, '| Chạy kiểm | npm test · 3/12 ĐỎ · An - 2026-12-04 |'] })
  const r = runCliFull(writeTemp('two-runs.md', two), '--require-done')
  assert.notEqual(r.code, 0, 'hai dòng Chạy kiểm phải chặn cổng')
  assert.match(r.out, /có 2 dòng \| Chạy kiểm \|/)
  assert.equal(runCliFull(writeTemp('one-run.md', table([DONE_ROW], { info: [TEST_RUN] })), '--require-done').code, 0)
})

function hookIn(files) {
  const dir = mkdtempSync(join(tmpdir(), 'hook-031-'))
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text, 'utf8')
  return spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PLUGIN_DATA: join(dir, 'data') },
  })
}

test('bảng trong trích dẫn `>` vẫn là bảng - script và hook đều đếm dòng TODO (v0.3.0 bỏ qua)', () => {
  const quoted = ['# Bảng', '', '> ' + HEAD.split('\n')[0], '> ' + HEAD.split('\n')[1], '> | M1 | a | | 1 | x | TODO |', '>> | M2 | b | | 2 | y | TODO |'].join('\n')
  assert.deepEqual(parseParity(quoted).rows.map((r) => `${r.id}:${r.status}`), ['M1:TODO', 'M2:TODO'])
  const r = hookIn({ 'parity-q.md': quoted })
  assert.equal(r.status, 0)
  assert.match(r.stdout, /Còn 2 dòng chưa xong/)
  const hook = readFileSync(join(ROOT, 'hooks', 'parity-reminder.mjs'), 'utf8').replaceAll('\r\n', '\n')
  assert.ok(hook.includes(quoteStep.toString()), 'hook và check-parity gỡ trích dẫn khác nhau')
})

test('khối code mở TRONG trích dẫn đóng khi trích dẫn hết; khối mở NGOÀI thì `> ```` bên trong là nội dung', () => {
  /* Bản đầu của v0.3.1 gỡ `>` ở mọi dòng trước khi nhận khối code: `> ```` không đóng nuốt hết M2, M3 -
     cổng --require-done thoát 0, hook im, trong khi v0.3.0 đỏ đúng (người kiểm độc lập chỉ ra). */
  const caseC = [
    '# Bảng', '', '## (a) Form', '', HEAD, '| M1 | a | | 1 | x | DONE |', '',
    '> Người thiết kế dặn:', '> ```', '> btn.disabled = !canSubmit', '',
    '## (b) Danh sách', '', HEAD, '| M2 | b | | 2 | y | TODO |', '| M3 | c | | 3 | z | MISSING |', '',
    '```js', 'list.reload()', '```', '',
  ].join('\n')
  assert.deepEqual(parseParity(caseC).rows.map((r) => `${r.id}:${r.status}`), ['M1:DONE', 'M2:TODO', 'M3:MISSING'])
  assert.notEqual(runCliFull(writeTemp('parity-c.md', caseC), '--require-done').code, 0, 'cổng phải đỏ như v0.3.0')
  assert.match(hookIn({ 'parity-c.md': caseC }).stdout, /Còn 2 dòng chưa xong/)

  /* Chiều ngược: khối mở ngoài trích dẫn, bên trong có `> ```` - đó là chữ trong ví dụ, không đóng khối.
     Gỡ `>` ở đây thì khối đóng sớm, dấu ``` thật mở một khối mới nuốt M5. */
  const caseD = [
    '# Bảng', '', HEAD, '| M4 | a | | 1 | x | TODO |', '', '```md', '> ```', '| M9 | ví dụ | | 9 | x | TODO |', '```', '',
    HEAD, '| M5 | b | | 2 | y | TODO |', '',
  ].join('\n')
  assert.deepEqual(parseParity(caseD).rows.map((r) => `${r.id}:${r.status}`), ['M4:TODO', 'M5:TODO'])
  assert.match(hookIn({ 'parity-d.md': caseD }).stdout, /Còn 2 dòng chưa xong/)
})

test('hook NÓI khi khối code / `<!--` mở mà không đóng (v0.3.0 im, trong khi script báo LỖI)', () => {
  for (const opener of ['```', '<!--']) {
    /* Dòng TODO nằm SAU chỗ mở: không được đếm - im ở đây là người dùng tưởng bảng sạch. */
    const text = ['# Bảng', '', opener, 'ví dụ', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n')
    const r = hookIn({ 'parity-mo.md': text })
    assert.equal(r.status, 0, 'hook không bao giờ được thoát khác 0')
    assert.match(r.stdout, /parity-mo\.md: có khối code/, `${opener}: ${r.stdout}`)
  }
  /* Khối đóng đủ: không nói gì về khối mở. */
  const closed = hookIn({ 'parity-dong.md': ['# Bảng', '', '```', 'ví dụ', '```', '', HEAD, '| M1 | a | | 1 | x | TODO |'].join('\n') })
  assert.ok(!/mở mà không đóng/.test(closed.stdout), closed.stdout)
  assert.match(closed.stdout, /Còn 1 dòng chưa xong/)
})

/* ------------------------------------------------ Quy trình đủ / nhẹ (v0.4, docs/decisions/0006) */

test('Quy trình: đọc chữ đầu của ô; thiếu / trống = đủ; chữ lạ = null', async () => {
  const { processMode, readProcess } = await import('../scripts/check-parity.mjs')
  for (const v of [null, '', '-', '(chưa chọn)', 'đủ', 'Đủ', 'du', 'đủ - màn có quyền']) assert.equal(processMode(v), 'du', String(v))
  for (const v of ['nhẹ', 'Nhẹ', 'nhe', 'nhẹ - 9 dòng, An - 2026-12-05', 'nhẹ (màn nhỏ)', 'nhẹ'.normalize('NFD')]) assert.equal(processMode(v), 'nhe', v)
  for (const v of ['light', 'nhanh', 'nhẹnhàng', 'không']) assert.equal(processMode(v), null, v)
  const md = table([DONE_ROW], { info: ['| **Quy trình** | `nhẹ` |'] })
  assert.equal(readProcess(md), 'nhẹ')
})

test('Quy trình nhẹ: NHẮC kể cả --quiet, không đổi mã thoát; đủ / thiếu dòng thì im', () => {
  /* Cổng xanh của màn đi đường nhẹ không được trông giống hệt cổng xanh của màn đã có vai khác soát. */
  const light = writeTemp('nhe.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ - màn 6 dòng |'] }))
  const r = runCliFull(light, '--quiet', '--require-done')
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /NHẮC Quy trình nhẹ \(.*nhe\.md\): Pha 3 .* bỏ qua/, '--quiet không in tên file - dòng nhắc phải tự mang tên file')
  for (const info of [[TEST_RUN, '| Quy trình | đủ |'], [TEST_RUN]]) {
    const full = runCliFull(writeTemp('du.md', table([DONE_ROW], { info })), '--require-done')
    assert.equal(full.code, 0, full.out)
    assert.doesNotMatch(full.out, /Quy trình/)
  }
})

test('Quy trình ghi sai hoặc hai dòng: LỖI, mã thoát 1 - không đoán chế độ thay người ghi', () => {
  const odd = runCliFull(writeTemp('la.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | light |'] })))
  assert.equal(odd.code, 1, odd.out)
  assert.match(odd.out, /LỖI {2}\| Quy trình \| phải bắt đầu bằng "đủ" hoặc "nhẹ", đang là "light"/)
  const two = runCliFull(writeTemp('hai.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ |', '| Quy trình | đủ |'] })))
  assert.equal(two.code, 1, two.out)
  assert.match(two.out, /có 2 dòng \| Quy trình \|/)
  assert.doesNotMatch(two.out, /NHẮC Quy trình nhẹ/, 'hai dòng thì không biết chế độ nào thật - không được nhắc như đã chọn nhẹ')
  /* Dòng trong khối ví dụ không phải dòng khai (cùng bộ đọc với Người duyệt / Chạy kiểm). */
  const fenced = table([DONE_ROW], { info: [TEST_RUN, '', '```md', '| Quy trình | nhẹ |', '```'] })
  assert.doesNotMatch(runCliFull(writeTemp('rao.md', fenced)).out, /Quy trình nhẹ/)
})

test('convert nhận ra chế độ nhẹ bằng ĐÚNG câu check-parity in ra; scan / convert dặn không tự đổi dòng Quy trình', () => {
  /* convert đọc phần chèn của check-parity để biết đi đường nào. Đổi câu in ở script mà quên skill thì convert
     không bao giờ thấy chế độ nhẹ - và không có gì đỏ. */
  const light = runCliFull(writeTemp('nhe2.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ |'] })))
  const phrase = light.out.match(/NHẮC Quy trình nhẹ/)?.[0]
  assert.ok(phrase, light.out)
  const convert = readFileSync(join(ROOT, 'skills', 'convert', 'SKILL.md'), 'utf8')
  assert.ok(convert.includes(phrase), 'convert phải trích đúng câu script in ra')
  assert.match(convert, /Không tự\s+đổi dòng `Quy trình`/)
  assert.match(readFileSync(join(ROOT, 'skills', 'scan', 'SKILL.md'), 'utf8'), /Không tự đổi dòng đó/)
})

test('Quy trình: dòng 3 ô, ô có gạch đứng thoát, bảng trong trích dẫn, nhãn NFD - không dòng nào được im lặng đọc thành đủ', () => {
  /* Phản biện 2026-12-05: cả bốn kiểu này làm người đọc thấy "nhẹ" mà script im lặng đọc "đủ" - cổng xanh của màn đi
     đường nhẹ lại trông giống hệt màn đã có vai khác soát. */
  const three = runCliFull(writeTemp('ba-o.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ | màn nhỏ |'] })))
  assert.equal(three.code, 1, three.out)
  assert.match(three.out, /phải có đúng hai ô/)

  const escaped = table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ - a \\| b |'] })
  const e = runCliFull(writeTemp('thoat.md', escaped))
  assert.equal(e.code, 0, e.out)
  assert.match(e.out, /NHẮC Quy trình nhẹ/, 'gạch đứng thoát là chữ trong ô, không phải ranh giới ô')

  const quoted = [
    '# Bảng', '', '> | | |', '> |---|---|', '> | Nguồn thiết kế | `x.html` |', `> | Hợp đồng | ${CONTRACT} |`,
    `> ${TEST_RUN}`, '> | Quy trình | nhẹ |', '', HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', '',
  ].join('\n')
  assert.match(runCliFull(writeTemp('trich.md', quoted)).out, /NHẮC Quy trình nhẹ/, 'bảng thông tin trong trích dẫn đọc như bảng thường')

  const nfd = table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ |'] })
  assert.match(runCliFull(writeTemp('nfd.md', nfd)).out, /NHẮC Quy trình nhẹ/, 'nhãn viết NFD vẫn là nhãn Quy trình')

  /* Kiểm độc lập v0.4: người viết tay hay thêm dấu hai chấm sau nhãn. Dòng KHÔNG mở bằng `|` thì không đọc lỏng nữa mà
     là LỖI chỉ cách sửa - xem bài HỒI QUY (c) cuối file. */
  for (const row of ['| Quy trình: | nhẹ |']) {
    const r = runCliFull(writeTemp('khong-gach-dau.md', table([DONE_ROW], { info: [TEST_RUN, row] })))
    assert.match(r.out, /NHẮC Quy trình nhẹ/, `"${row}" phải được đọc là nhẹ`)
  }
  const second = runCliFull(writeTemp('hai-kieu.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | đủ |', 'Quy trình | nhẹ |'] })))
  assert.equal(second.code, 1, second.out)
  assert.match(second.out, /mở dòng bằng dấu \|/)
  assert.doesNotMatch(second.out, /NHẮC Quy trình nhẹ/)
  for (const row of ['| Qui trình | nhẹ |', '| Quy trình： | nhẹ |']) {
    assert.match(runCliFull(writeTemp('qui.md', table([DONE_ROW], { info: [TEST_RUN, row] }))).out, /NHẮC Quy trình nhẹ/, row)
  }
})

test('dòng văn có gạch đứng ở đầu file KHÔNG phải dòng bảng thông tin - không được thành chữ ký hay dấu chạy kiểm', () => {
  /* Lượt kiểm 2 v0.4: bản sửa đầu bọc mọi dòng có `|` thành dòng bảng, và một câu văn làm --require-review /
     --require-done thoát 0. Theo GFM, dòng không mở bằng `|` chỉ là dòng bảng khi nằm liền trong một bảng đang mở. */
  const pre = (lines, info = []) =>
    ['# Bảng', '', ...lines, '', META(CONTRACT, info), HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')
  const prose = [
    ['Người duyệt | ghi tên khi duyệt xong'],
    ['Ghi chú cho người duyệt:', 'Người duyệt | <tên> - <ngày>', 'rồi mới chuyển sang Pha 2.'],
    ['`Người duyệt | An - 2026-12-01`'],
    ['Ví dụ:', '', '    | Người duyệt | An - 2026-12-01 |'],
    ['<pre>', '| Người duyệt | An - 2026-12-01 |', '</pre>'],
  ]
  for (const lines of prose) {
    const r = runCliFull(writeTemp('van.md', pre(lines)), '--require-review')
    assert.equal(r.code, 1, `${lines.join(' / ')}\n${r.out}`)
  }
  const runProse = runCliFull(writeTemp('van2.md', pre(['Chạy kiểm | npm test · 12/12 xanh · An - 2026-12-03'])), '--require-done')
  assert.equal(runProse.code, 1, runProse.out)
  /* Chỗ giữ chỗ không phải tên người duyệt. */
  const holder = runCliFull(writeTemp('giu-cho.md', table([DONE_ROW], { info: [TEST_RUN, '| Người duyệt | <tên> - <YYYY-MM-DD> |'] })), '--require-review')
  assert.equal(holder.code, 1, holder.out)
  /* Nhãn có dấu hai chấm là cùng một dòng: hai dòng Chạy kiểm thì phải báo. */
  const twoRuns = runCliFull(writeTemp('hai-chay.md', table([DONE_ROW], { info: [TEST_RUN, '| Chạy kiểm: | npm test · 3/12 ĐỎ · An - 2026-12-03 |'] })), '--require-done')
  assert.equal(twoRuns.code, 1, twoRuns.out)
})

test('sổ nhớ của hook đầy: loại dự án CŨ nhất, không loại dự án vừa dùng (trần 50 dự án)', () => {
  /* Bài thi bug nội bộ (2026-12-24): ghi đè `{ ...seen, [cwd]: … }` giữ VỊ TRÍ cũ của khoá đã có, nên dự án
     vừa dùng vẫn đứng đầu hàng, bị loại khi có dự án thứ 51, rồi bị nhắc lại y nguyên. */
  const base = mkdtempSync(join(tmpdir(), 'hook-lru-'))
  const data = join(base, 'data')
  const run = (cwd) =>
    spawnSync(process.execPath, [join(ROOT, 'hooks', 'parity-reminder.mjs')], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PLUGIN_DATA: data },
    }).stdout.trim()
  const project = (name, n) => {
    const d = join(base, name)
    mkdirSync(d, { recursive: true })
    const rows = Array.from({ length: n }, (_, i) => `| M${i + 1} | a | | 1 | x | TODO |`)
    writeFileSync(join(d, 'parity-a.md'), [HEAD, ...rows].join('\n') + '\n', 'utf8')
    return d
  }

  const a = project('a', 1)
  assert.notEqual(run(a), '', 'lần đầu phải nói')
  /* Thêm dự án lạ vào SAU dự án a cho sổ đầy đúng trần. */
  const store = join(data, 'parity-reminder.json')
  const book = JSON.parse(readFileSync(store, 'utf8'))
  for (let i = Object.keys(book.byCwd).length; i < 50; i += 1) book.byCwd[`/la/${i}`] = { sig: 'x', session: null }
  writeFileSync(store, JSON.stringify(book))

  project('a', 2)
  assert.notEqual(run(a), '', 'con số đổi - a giờ là dự án vừa dùng')
  const b = project('b', 1)
  assert.notEqual(run(b), '', 'dự án thứ 51 đẩy một mục ra')
  assert.equal(run(a), '', 'mục bị đẩy ra không được là dự án vừa dùng')
})

/* ------------------------------------------- bài thi bug nội bộ 2026-12-24: xanh giả ở bộ đọc bảng */

test('HỒI QUY: dòng mã sai khuôn có chữ "trạng thái" trong ô vẫn là LỖI, không bị nuốt thành hàng tiêu đề', () => {
  /* Bản cũ coi mọi dòng có mã sai khuôn mà có ô CHỨA chữ "trạng thái" là hàng tiêu đề mới: dòng M1b bị nuốt, các
     dòng sau đọc lệch cột, CLI in "Bảng dùng được" và thoát 0 trên một dòng TODO. */
  const rows = [
    '| M1 | Gửi | | 1 | gửi đơn đi | DONE |',
    '| M1b | Gửi | | 2 | chuyển sang trạng thái SUBMITTED | TODO |',
    '| M2 | Huỷ | | 3 | bấm huỷ thì hỏi lại | DONE |',
  ]
  const parsed = parseParity(table(rows, { info: [TEST_RUN] }))
  assert.deepEqual(parsed.rows.map((r) => `${r.id}:${r.status}`), ['M1:DONE', 'M2:DONE'], 'M2 không được đọc lệch cột')
  assert.ok(parsed.issues.some((x) => x.level === 'error' && /M1b/.test(`${x.id} ${x.message}`)), JSON.stringify(parsed.issues))
  const r = runCliFull(writeTemp('m1b.md', table(rows, { info: [TEST_RUN] })))
  assert.equal(r.code, 1, r.out)
})

test('HỒI QUY: lời ghi Chạy kiểm có MỘT tỉ số a/b với a ≠ b thì không phải chạy xanh, dù tỉ số đó không đứng đầu', () => {
  /* docs/interop.md: "`a/b` hay `a of b` thì `a = b`". Bản cũ chỉ soát tỉ số ĐẦU TIÊN. */
  for (const run of [
    'npm test · unit 48/48 pass, e2e 3/5 pass · An - 2026-12-03',
    'npm test · 48/48 xanh, e2e 2 of 3 · An - 2026-12-03',
  ]) {
    assert.notEqual(testRunProblem(run), null, run)
  }
  assert.equal(testRunProblem('npm test · unit 48/48 xanh, e2e 5/5 xanh · An - 2026-12-03'), null, 'mọi tỉ số khớp thì vẫn là xanh')
})

test('HỒI QUY: hai lớp chặn hàng tiêu đề giả - mỗi lớp có ca riêng của nó', () => {
  const read = (bad) =>
    parseParity(table(['| M1 | Gửi | | 1 | gửi đơn đi | DONE |', bad, '| M2 | Huỷ | | 3 | bấm huỷ thì hỏi lại | DONE |'], { info: [TEST_RUN] }))
  /* Lớp 1 - tên cột phải BẮT ĐẦU bằng "Trạng thái": dòng không có ô giá trị trạng thái nào, ô chỉ NHẮC chữ đó. */
  const noStatus = read('| M1b | Gửi | | 2 | chuyển sang trạng thái SUBMITTED |  |')
  assert.deepEqual(noStatus.rows.map((r) => `${r.id}:${r.status}`), ['M1:DONE', 'M2:DONE'], 'lớp neo đầu tên cột')
  /* Lớp 2 - hàng có ô là giá trị trạng thái là dòng dữ liệu: ô Mục bắt đầu đúng bằng chữ "Trạng thái". */
  const startsWith = read('| M1c | Trạng thái đơn | | 2 | badge đổi màu | TODO |')
  assert.deepEqual(startsWith.rows.map((r) => `${r.id}:${r.status}`), ['M1:DONE', 'M2:DONE'], 'lớp giá trị trạng thái')
  for (const [p, id] of [[noStatus, 'M1b'], [startsWith, 'M1c']]) {
    assert.ok(p.issues.some((x) => x.level === 'error' && new RegExp(id).test(`${x.id} ${x.message}`)), `${id}: ${JSON.stringify(p.issues)}`)
  }
})

/* ------------------------------------------- bộ đọc dòng thông tin: chỉ dòng mở bằng `|` (v0.4, hướng 1) */

const SIG = '| Người duyệt | An - 2026-12-01 |'
/** Bảng thông tin chuẩn, rồi `extra` LIỀN dưới nó (không dòng trống), rồi bảng dòng. */
const withInfo = (extra, info = []) =>
  ['# Bảng', '', META(CONTRACT, info).replace(/\n$/, ''), ...extra, '', HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')

test('HỒI QUY (a): dòng thông tin trong khối code nằm TRONG trích dẫn là ví dụ - không thành chữ ký, dấu chạy kiểm hay "nhẹ"', () => {
  /* Bài thi bug nội bộ 2026-12-24: bộ đọc dòng thông tin nhận khối code trên dòng CHƯA gỡ `>`, nên `> ```` không mở
     khối nào; rồi nó gỡ `>` và đọc dòng bên trong như dòng bảng. Cổng --require-review / --require-done thoát 0 trên
     chữ ký chỉ có trong ví dụ. Bộ đọc bảng dòng gỡ `>` TRƯỚC rồi mới nhận khối - hai bộ đọc phải cùng một thứ tự. */
  for (const fence of ['```', '~~~']) {
    const sig = withInfo(['', '> Ví dụ bảng đã duyệt:', `> ${fence}md`, `> ${SIG}`, `> ${fence}`])
    const r = runCliFull(writeTemp('a-ky.md', sig), '--require-review')
    assert.equal(r.code, 1, `${fence}: chữ ký trong ví dụ không phải chữ ký\n${r.out}`)
    const deep = withInfo(['', `>> ${fence}`, `>> ${SIG}`, `>> ${fence}`])
    assert.equal(runCliFull(writeTemp('a-ky2.md', deep), '--require-review').code, 1, `${fence} trong trích dẫn hai tầng`)
    const run = withInfo(['', `> ${fence}`, `> ${TEST_RUN}`, `> ${fence}`])
    const d = runCliFull(writeTemp('a-chay.md', run), '--require-done')
    assert.equal(d.code, 1, `${fence}: dấu chạy kiểm trong ví dụ không phải dấu chạy kiểm\n${d.out}`)
    /* "nhẹ" trong ví dụ mà được đọc thì Pha 3 bị bỏ - đúng chiều nguy hiểm của dòng Quy trình. */
    const light = withInfo(['', `> ${fence}`, '> | Quy trình | nhẹ |', `> ${fence}`], [TEST_RUN])
    assert.doesNotMatch(runCliFull(writeTemp('a-nhe.md', light)).out, /Quy trình nhẹ/, `${fence}: "nhẹ" trong ví dụ`)
  }
})

test('HỒI QUY (b): gạch đầu dòng, trích dẫn, dòng không mở bằng | ngay dưới bảng - LỖI chỉ cách sửa, không thành chữ ký', () => {
  /* Lượt kiểm 3 v0.4: cờ "đang trong bảng" bật ở mọi dòng mở bằng `|` (không cần hàng ---) và không tắt khi gặp đầu
     khối mới (`*`, `>`), nên các dòng dưới đây thành chữ ký / dấu chạy kiểm hợp lệ - v0.3.1 đỏ đúng. Nay chỉ dòng mở
     bằng `|` (sau khi gỡ `>`) được đọc; dòng mang nhãn mà không mở bằng `|` là LỖI, và câu LỖI nói cách sửa. */
  const cases = [
    [['* Người duyệt | An - 2026-12-01'], '--require-review'],
    [['- **Người duyệt** | An - 2026-12-01'], '--require-review'],
    [['1. Người duyệt | An - 2026-12-01'], '--require-review'],
    [['* | Người duyệt | An - 2026-12-01 |'], '--require-review'],
    [['> Người duyệt | An - 2026-12-01'], '--require-review'],
    [['', '| Ghi chú | đọc kỹ trước khi dựng |', 'Người duyệt | An - 2026-12-01'], '--require-review'],
    [['* Chạy kiểm | npm test · 12/12 xanh · An - 2026-12-03'], '--require-done'],
    [['> Chạy kiểm | npm test · 12/12 xanh · An - 2026-12-03'], '--require-done'],
  ]
  for (const [extra, flag] of cases) {
    const r = runCliFull(writeTemp('b.md', withInfo(extra)), flag)
    assert.equal(r.code, 1, `${extra.join(' / ')}\n${r.out}`)
    assert.match(r.out, /LỖI .*không mở bằng dấu \|.*mở dòng bằng dấu \|/, `${extra.join(' / ')}: câu LỖI phải chỉ cách sửa\n${r.out}`)
  }
})

test('HỒI QUY (c): bảng thông tin không có | đầu dòng ghi "nhẹ" - LỖI chỉ cách sửa, không im lặng đọc "đủ"', () => {
  /* GitHub vẽ bảng không có `|` đầu dòng thành bảng, người đọc thấy "nhẹ"; bản b8d361a chỉ đọc dòng không có `|` đầu
     khi một dòng có `|` đã "mở bảng", nên cả bảng này bị bỏ qua và script đọc "đủ" mà không nói gì. Hướng 1 không đoán
     bảng GFM: dòng mang nhãn mà không mở bằng `|` là LỖI. */
  const pipeless = [
    '# Bảng', '', 'Mục | Giá trị', '--- | ---', 'Nguồn thiết kế | `x.html`', `Hợp đồng | ${CONTRACT}`, 'Quy trình | nhẹ - màn nhỏ', '',
    HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', '',
  ].join('\n')
  const r = runCliFull(writeTemp('c.md', pipeless))
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /LỖI .*Quy trình.*không mở bằng dấu \|.*mở dòng bằng dấu \|/, r.out)
  /* Bảng mở bằng `|` mà một dòng thiếu `|` đầu: cũng LỖI, không đọc lỏng như b8d361a. */
  for (const row of ['Quy trình | nhẹ |', 'Quy trình | nhẹ']) {
    const m = runCliFull(writeTemp('c2.md', table([DONE_ROW], { info: [TEST_RUN, row] })))
    assert.equal(m.code, 1, `${row}\n${m.out}`)
    assert.match(m.out, /mở dòng bằng dấu \|/, row)
  }
  /* Một dòng "nhẹ" đọc được + một dòng Quy trình không đọc được: không biết chế độ nào thật - không nhắc như đã chọn nhẹ. */
  const mixed = runCliFull(writeTemp('c3.md', table([DONE_ROW], { info: [TEST_RUN, '| Quy trình | nhẹ |', 'Quy trình | đủ'] })))
  assert.equal(mixed.code, 1, mixed.out)
  assert.doesNotMatch(mixed.out, /NHẮC Quy trình nhẹ/, mixed.out)
})

test('HỒI QUY: hai dòng | Người duyệt | thì không biết dòng nào thật - không tính là đã duyệt', () => {
  /* Bộ đọc lấy dòng ĐẦU: một dòng chép từ bảng khác (trong trích dẫn) đứng trên dòng "(chưa duyệt)" thật của bảng làm
     --require-review thoát 0. Chạy kiểm và Quy trình đã có luật "đúng một dòng"; Người duyệt thì chưa. */
  const two = [
    '# Bảng', '', '> Bảng mẫu đã duyệt:', '>', '> | | |', '> |---|---|', `> ${SIG}`, '',
    META(CONTRACT, ['| Người duyệt | (chưa duyệt) |']), HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', '',
  ].join('\n')
  const r = runCliFull(writeTemp('hai-ky.md', two), '--require-review')
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /có 2 dòng \| Người duyệt \|/, r.out)
})

test('QUYẾT ĐỊNH: dòng | Người duyệt | … | mở bằng | mà không có hàng --- VẪN được nhận (như v0.3.1)', () => {
  /* Không có hàng `---` thì GitHub không vẽ bảng, nhưng hiện nguyên chữ "| Người duyệt | An - 2026-12-01 |": người đọc
     thấy đúng thứ script đọc. Các ca xanh giả (a) (b) là chỗ người đọc thấy một ví dụ, một gạch đầu dòng, một trích dẫn
     mà script đọc thành chữ ký; dòng này không thuộc loại đó. Từ chối nó thì bảng viết tay từng dòng rời (và bảng v0.3)
     đỏ oan mà không chặn thêm được xanh giả nào. Đổi quyết định này thì đổi bài kiểm này, cùng một lần. */
  const alone = ['# Bảng', '', SIG, '', `| Hợp đồng | ${CONTRACT} |`, '', HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')
  const underProse = ['# Bảng', '', 'Bảng này đã được duyệt:', SIG, '', META(CONTRACT), HEAD, DONE_ROW, '', '## Danh sách lệch', '(không)', ''].join('\n')
  for (const [name, text] of [['tran-rieng.md', alone], ['tran-duoi-van.md', underProse]]) {
    const r = runCliFull(writeTemp(name, text), '--require-review')
    assert.equal(r.code, 0, `${name}\n${r.out}`)
    assert.match(r.out, /Người duyệt: An - 2026-12-01/, name)
  }
})

test('dòng TODO trong <pre> vẫn bị báo: bộ đọc dòng thông tin bỏ qua <pre>, bộ đọc bảng dòng thì KHÔNG', () => {
  /* Với dòng thông tin, <pre> là ví dụ - chữ ký trong ví dụ không phải chữ ký. Với dòng TODO thì ngược lại: bỏ qua là
     im lặng trên việc chưa làm, nên bộ đọc bảng dòng vẫn đếm (thà đỏ oan). Dùng chung bộ duyệt dòng không được kéo
     luật <pre> sang bảng dòng. */
  const inside = table([DONE_ROW, '<pre>', '| M3 | c | | 3 | việc thứ ba | TODO |', '</pre>'], { info: [TEST_RUN] })
  const a = runCliFull(writeTemp('pre-a.md', inside))
  assert.equal(a.code, 1, a.out)
  assert.match(a.out, /còn 1 dòng TODO: M3/)
  const whole = [
    '# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', '<pre>', HEAD, '| M3 | c | | 3 | việc thứ ba | TODO |', '</pre>', '',
    '## Danh sách lệch', '(không)', '',
  ].join('\n')
  const b = runCliFull(writeTemp('pre-b.md', whole))
  assert.equal(b.code, 1, b.out)
  assert.match(b.out, /còn 1 dòng TODO: M3/)
  assert.match(hookIn({ 'parity-pre.md': whole }).stdout, /Còn 1 dòng chưa xong/, 'hook đếm như script')
})

test('MỘT bộ duyệt dòng: hook giữ bản chép Y HỆT blockWalker, và bảng dòng, dòng thông tin, hook đều đi qua nó', () => {
  /* Lỗ (a) sinh ra vì bộ đọc dòng thông tin tự ghép ba bước theo thứ tự khác bộ đọc bảng dòng. Một hàm tự ghép lại
     là lỗ cũ quay về - bài này đỏ khi một bên thôi gọi blockWalker. */
  const hook = readFileSync(join(ROOT, 'hooks', 'parity-reminder.mjs'), 'utf8').replaceAll('\r\n', '\n')
  assert.ok(hook.includes(blockWalker.toString()), 'hook và check-parity duyệt dòng khác nhau')
  /* Tách dòng, tách ô, chuẩn hoá ô: cũng một bản (hướng 2, 2026-12-24). */
  for (const fn of [splitLines, cleanCell, splitCells]) assert.ok(hook.includes(fn.toString()), `hook và check-parity khác nhau ở ${fn.name}`)
  const script = readFileSync(CLI, 'utf8').replaceAll('\r\n', '\n')
  const body = (src, name) => {
    const start = src.indexOf(`function ${name}(`)
    assert.ok(start >= 0, `không thấy hàm ${name}`)
    const end = src.slice(start + 1).search(/\n(?:export )?function /)
    return src.slice(start, end < 0 ? undefined : start + 1 + end)
  }
  const counter = body(hook, 'countUnfinished')
  assert.match(counter, /blockWalker\(\)/, 'hook phải đếm qua blockWalker')
  assert.match(counter, /splitLines\(/, 'hook phải tách dòng qua splitLines')
  assert.match(counter, /splitCells\(/, 'hook phải tách ô qua splitCells')
  for (const fn of ['parseParity', 'readInfoRow']) {
    const b = body(script, fn)
    assert.match(b, /blockWalker\(\)/, `${fn} phải duyệt dòng qua blockWalker`)
    assert.match(b, /splitLines\(/, `${fn} phải tách dòng qua splitLines`)
    assert.match(b, /splitCells\(/, `${fn} phải tách ô qua splitCells`)
    assert.doesNotMatch(b, /\b(?:fenceStep|commentStep|quoteStep)\(/, `${fn} không được tự ghép lại các bước`)
    assert.doesNotMatch(b, /slice\(1, -1\)|split\(\/\\r\?\\n\/\)/, `${fn} không được tự tách ô / tách dòng`)
  }
})

/* -------- đọc như GitHub hiện ra ở những chỗ người viết VÔ TÌNH gặp (lượt tấn công độc lập 2026-12-24, hướng 2) -------- */

const tail = ['', '## Danh sách lệch', '(không)', '']

test('HỒI QUY G1: ``` nằm trong <!-- --> không mở khối code - dòng TODO / MISSING GitHub vẫn vẽ phải được đếm, cả ở hook', () => {
  /* blockWalker gọi fenceStep cả khi một khối `<!--` đang mở, nên ``` trong chú thích (chú thích che một ví dụ code)
     mở "khối code" cho script tới tận ``` kế tiếp. Theo CommonMark, trong khối HTML thì ``` là chữ thô. GitHub vẽ M3, M4;
     --require-done thoát 0 và hook im. */
  const hidden = [
    '# Bảng', '', META(CONTRACT, [TEST_RUN]), HEAD, DONE_ROW, '', '## (b) Nút', '', '<!--', '```', '-->', HEAD,
    '| M3 | Lưu | | 3 | lưu rồi quay về | TODO |', '| M4 | Huỷ | | 4 | hỏi lại trước khi bỏ | MISSING |', '<!--', '```', '-->', ...tail,
  ].join('\n')
  assert.deepEqual(parseParity(hidden).rows.map((r) => `${r.id}:${r.status}`), ['M2:DONE', 'M3:TODO', 'M4:MISSING'])
  assert.equal(runCliFull(writeTemp('g1.md', hidden), '--require-done').code, 1)
  assert.match(hookIn({ 'parity-g1.md': hidden }).stdout, /Còn 2 dòng chưa xong/)
  /* Bảng thông tin kẹp giữa hai chú thích như vậy: dòng "(chưa duyệt)" thật phải được đọc - một chữ ký chép trong chú
     thích nội dòng không được thay nó. */
  const sig = [
    '# Bảng', '', '<!--', '```', '-->', META(CONTRACT, ['| Người duyệt | (chưa duyệt) |']).replace(/\n$/, ''), '<!--', '```', '-->', '',
    'Ghi chú <!--', SIG, '-->', '', HEAD, DONE_ROW, ...tail,
  ].join('\n')
  assert.equal(runCliFull(writeTemp('g1-ky.md', sig), '--require-review').code, 1)
})

test('HỒI QUY: bảng không có | cuối dòng vẫn là bảng - còn TODO thì không được thoát 0; hook đếm như script', () => {
  /* GFM không bắt buộc `|` cuối dòng. `slice(1, -1)` vứt ô cuối: hàng tiêu đề mất cột "Trạng thái", cả bảng bị bỏ qua
     im lặng, "Bảng dùng được" (bài thi bug nội bộ 2026-12-24, lượt có plugin). */
  const open = (r) => r.replace(/ \|$/, '')
  const text = [
    '# Bảng', '', META(CONTRACT, [TEST_RUN]), ...HEAD.split('\n').map(open), open(DONE_ROW), '| M3 | Gửi | | 3 | gửi đơn đi | TODO', ...tail,
  ].join('\n')
  assert.deepEqual(parseParity(text).rows.map((r) => `${r.id}:${r.status}`), ['M2:DONE', 'M3:TODO'])
  const r = runCliFull(writeTemp('khong-ong-cuoi.md', text))
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /còn 1 dòng TODO: M3/)
  assert.match(hookIn({ 'parity-ong.md': text }).stdout, /Còn 1 dòng chưa xong/)
  /* Cùng gốc: dòng khai hợp đồng không có | cuối không được thành "không khai" rồi đọc bảng v9 bằng luật v1. */
  const v9 = table([DONE_ROW], { contract: null, info: ['| Hợp đồng | parity-table v9'] })
  assert.equal(runCliFull(writeTemp('v9.md', v9)).code, 2)
})

test('HỒI QUY: BOM, CR đơn, NFD, ký tự vô hình, \\( - đọc như GitHub hiện ra', () => {
  /* BOM: `<!--` ở dòng 1 không được nhận vì BOM đứng trước, chữ ký trong chú thích thành chữ ký. */
  const bom = '\uFEFF' + ['<!-- bảng cũ', SIG, '-->', '', META(CONTRACT), HEAD, DONE_ROW, ...tail].join('\n')
  assert.equal(runCliFull(writeTemp('bom.md', bom), '--require-review').code, 1, 'chữ ký trong chú thích ở dòng 1 sau BOM')
  /* CR đơn (Mac cũ): cả file đọc được, dòng TODO được đếm ở cả script lẫn hook. */
  const cr = table([DONE_ROW, '| M3 | c | | 3 | việc thứ ba | TODO |'], { info: [TEST_RUN] }).replaceAll('\n', '\r')
  const c = runCliFull(writeTemp('cr.md', cr))
  assert.equal(c.code, 1, c.out)
  assert.match(c.out, /còn 1 dòng TODO: M3/)
  assert.match(hookIn({ 'parity-cr.md': cr }).stdout, /Còn 1 dòng chưa xong/)
  /* Dấu thoát Markdown: `\(` hiện là `(` - tự nó (không nhờ luật nào khác) "\(chưa duyệt)" phải là chưa điền. */
  assert.equal(cleanCell('\\(chưa duyệt\\)'), '(chưa duyệt)')
  assert.equal(isFilled('\\(chưa duyệt)'), false)
  /* Giá trị ô: NFD, ký tự vô hình, dấu thoát - GitHub hiện "(chưa duyệt)" / "(chưa chạy)". */
  for (const v of ['(chưa duyệt)'.normalize('NFD'), '\u200B(chưa duyệt)', '\u00AD(chưa duyệt)', '\u2060(chưa duyệt)', '\\(chưa duyệt)']) {
    const r = runCliFull(writeTemp('o.md', table([DONE_ROW], { info: [`| Người duyệt | ${v} |`] })), '--require-review')
    assert.equal(r.code, 1, JSON.stringify(v))
  }
  for (const v of [
    'npm test · 12/12 xanh (chưa chạy lại sau khi sửa) · An - 2026-12-01'.normalize('NFD'),
    'npm test · 12/12 xanh (chưa\u200B chạy lại sau khi sửa) · An - 2026-12-01',
    '\\(chưa chạy\\) · ok · An - 2026-12-01',
  ]) {
    const r = runCliFull(writeTemp('d.md', table([DONE_ROW], { info: [`| Chạy kiểm | ${v} |`] })), '--require-done')
    assert.equal(r.code, 1, JSON.stringify(v))
  }
})

test('Người duyệt phải đúng khuôn <tên> - <YYYY-MM-DD>: "Chờ duyệt", "N/A", "Đang chờ khách", "An", "(chưa duyệt)" NFD đều ĐỎ', () => {
  /* Bản trước nhận mọi chữ không bắt đầu bằng "chưa": "Chờ duyệt", "N/A" là đã duyệt. Danh sách chữ "chưa duyệt" không
     bao giờ đủ; khuôn thì đủ - như phần cuối dòng Chạy kiểm. */
  const run = (v) => runCliFull(writeTemp('khuon.md', table([DONE_ROW], { info: [`| Người duyệt | ${v} |`] })), '--require-review')
  for (const v of ['Chờ duyệt', 'N/A', 'Đang chờ khách', 'An', '(chưa duyệt)'.normalize('NFD'), 'An - 2026-02-30', '- 2026-12-01', 'An - 2026-12-01 (rút lại)']) {
    const r = run(v)
    assert.equal(r.code, 1, `${v}\n${r.out}`)
  }
  assert.match(run('Chờ duyệt').out, /<tên> - <YYYY-MM-DD>/, 'câu LỖI nói khuôn đúng')
  for (const v of ['An - 2026-12-01', 'Nguyễn Văn An - 2026-12-01', 'Người duyệt mẫu - 2026-12-04', 'An – 2026-12-01']) {
    const r = run(v)
    assert.equal(r.code, 0, `${v}\n${r.out}`)
  }
})

test('Phần đầu file: nhãn Người duyệt / Chạy kiểm / Quy trình / Hợp đồng đứng trước | quá một lần (đếm trên chữ thô) là LỖI, nêu số dòng', () => {
  /* Chữ ký giấu ở chỗ script không biết là ẩn (khối HTML, chú thích nội dòng, alt ảnh…) thì một bộ hiển thị tự viết không
     đọc lại được. Nhưng bảng do scan sinh luôn có dòng thật: đếm trên chữ thô thì bản giấu thành lần thứ hai - đỏ, dù
     không biết lần nào bị giấu. */
  const withReal = (extra, label = 'Người duyệt') =>
    ['# Bảng', '', META(CONTRACT, [`| ${label} | (chưa duyệt) |`]), ...extra, '', HEAD, DONE_ROW, ...tail].join('\n')
  for (const extra of [
    ['<details>', '', SIG, '', '</details>'],
    ['Ghi chú <!--', SIG, '-->'],
    ['<!-- | Người duyệt | An - 2026-11-01 | -->'],
    ['![ảnh', SIG, '](x.png)'],
  ]) {
    const r = runCliFull(writeTemp('dem.md', withReal(extra)))
    assert.equal(r.code, 1, `${extra.join(' / ')}\n${r.out}`)
    assert.match(r.out, /LỖI .*Người duyệt.* 2 lần .*dòng \d+, \d+/, `${extra.join(' / ')}\n${r.out}`)
  }
  /* Nhãn viết lạ vẫn được đếm: ký tự vô hình, thẻ HTML, thực thể HTML. */
  for (const label of ['Người\u200Bduyệt', '<b>Người duyệt</b>', 'Ng&#432;ời duyệt']) {
    const r = runCliFull(writeTemp('dem2.md', withReal(['<!--', SIG, '-->'], label)))
    assert.equal(r.code, 1, `${label}\n${r.out}`)
    assert.match(r.out, / 2 lần /, label)
  }
  const twoContracts = ['# Bảng', '', `<!-- | Hợp đồng | ${CONTRACT} | -->`, META(CONTRACT), HEAD, DONE_ROW, ...tail].join('\n')
  const h = runCliFull(writeTemp('hd.md', twoContracts))
  assert.equal(h.code, 1, h.out)
  assert.match(h.out, /Hợp đồng.* 2 lần /)
  /* Bảng mẫu, bảng scan sinh và bảng mẫu của benchmark không tự vấp luật này. */
  const scanned = join(mkdtempSync(join(tmpdir(), 'scan-dem-')), 'parity.md')
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'scan-design.mjs'), join(ROOT, 'examples', 'expense-claim', 'design', 'expense-claim.html'), '--out', scanned, '--quiet'])
  for (const f of [join(ROOT, 'templates', 'parity-table.md'), join(ROOT, 'benchmarks', 'maintenance', 'parity-lich-hen.md'), scanned]) {
    assert.doesNotMatch(runCliFull(f).out, / lần ở phần đầu file/, f)
  }
})

test('HỒI QUY O01: trích dẫn có tab sau dấu > vẫn là trích dẫn - bảng thông tin trong đó được đọc', () => {
  /* CommonMark cho tab đứng thay dấu cách sau `>`. quoteStep chỉ bỏ một dấu cách, tab còn lại làm dòng trông như khối
     code thụt lề - GitHub vẽ bảng có chữ ký, script không thấy (đỏ oan). */
  const quoted = META(CONTRACT, ['| Người duyệt | An - 2026-12-01 |']).replace(/\n$/, '').split('\n').map((l) => `>\t${l}`)
  const r = runCliFull(writeTemp('tab.md', ['# Bảng', '', ...quoted, '', HEAD, DONE_ROW, ...tail].join('\n')), '--require-review')
  assert.equal(r.code, 0, r.out)
})

test('Chạy kiểm: các cách ghi một lần chạy hỏng / chưa chạy mà người viết hay dùng đều không phải chạy xanh', () => {
  /* Lượt tấn công 2026-12-24 (nhóm vô tình): chữ hỏng ngoài danh sách, tỉ số viết khác, phủ định đứng sau chữ xanh, chữ
     "chưa chạy" ở phần lệnh / phần tên, kết quả bị gạch ngang (đã rút). Danh sách vẫn là danh sách: chữ hỏng mới chưa có
     ở đây thì vẫn lọt - dòng này là lời khai (known-issues). */
  for (const v of [
    'npm test · pass · exit code: 1 · An - 2026-12-01',
    'npm test · xanh: không · An - 2026-12-01',
    'npm test · ~~48/48 xanh~~ chạy lại: 3 bài tạch · An - 2026-12-01',
    'npm test · ok (dự kiến, sẽ chạy khi có máy) · An - 2026-12-01',
    'npm test · ✅ 45 pass · ❌ 3 · An - 2026-12-01',
    'npm test · green? no - red, 3 tests · An - 2026-12-01',
    'npm test · 48 passed; npm ERR! code ELIFECYCLE · An - 2026-12-01',
    'npm test · 48/48 xanh (của commit cũ abc123, bản này chưa thử) · An - 2026-12-01',
    'npm test · 45 passed, 3 panicked · An - 2026-12-01',
    'npm test · 45 passed · 3 aborted · An - 2026-12-01',
    'npm test · ~~12/12 xanh~~ · An - 2026-12-01',
    'npm test · 3\u204412 xanh · An - 2026-12-01',
    'npm test (chưa chạy - CI hỏng) · xanh · An - 2026-12-01',
    'npm test · xanh · An (chưa chạy) - 2026-12-01',
    'npm test · 3 trong 12 xanh · An - 2026-12-01',
    'npm test · 12/12 xanh (lần trước); lần này 4 test vỡ · An - 2026-12-01',
  ]) {
    assert.notEqual(testRunProblem(v), null, v)
  }
  /* Vẫn là chạy xanh: không được đỏ oan vì các luật trên. */
  for (const v of [
    'npm test · 12/12 xanh · An - 2026-12-01',
    'npm test · 48 passed, 2 skipped · An - 2026-12-01',
    'node --test · pass 48, fail 0 · An - 2026-12-01',
    'npm test · ✅ 48 pass · ❌ 0 · An - 2026-12-01',
    'npm run e2e · 12/12 xanh, đã chạy lại sau khi sửa · An - 2026-12-01',
  ]) {
    assert.equal(testRunProblem(v), null, v)
  }
})

/* ------------------------------------------------ mã truy vết, --quiet, ô hành vi (bài thi bug đề 9, 2026-12-24) */

test('HỒI QUY: MỌI dấu @parity trên một dòng đều được đọc, không chỉ dấu đầu', async () => {
  /* JSX hay viết hai chú thích trên một dòng. Bản cũ chỉ khớp dấu `@parity:` đầu: mã thứ hai không được quét, mã mồ
     côi lọt, script in "khớp hai chiều" và thoát 0. */
  const { parseTraceIds } = await import('../scripts/check-parity.mjs')
  assert.deepEqual(parseTraceIds('<button /* @parity: M1 */ onClick={save /* @parity: M9, M10 */}>'), ['M1', 'M9', 'M10'])
  const dir = codeDir({ 'src/Form.jsx': '<button /* @parity: M2 */ onClick={save /* @parity: M9 */}>Lưu</button>\n' })
  const file = join(dir, 'parity-man.md')
  writeFileSync(file, table([DONE_ROW], { info: [TEST_RUN] }))
  const r = runCliFull(file, '--trace', join(dir, 'src'))
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /code mang mã M9 mà bảng không có dòng nào/)
})

/** Một dự án có nhiều màn: mỗi bảng một file, code chung một thư mục `src`. */
function screens(tables, code) {
  const dir = codeDir(code)
  const files = Object.entries(tables).map(([name, rows]) => {
    const f = join(dir, name)
    writeFileSync(f, table(rows, { info: [TEST_RUN] }))
    return f
  })
  return { dir, files }
}
const row = (id, status = 'DONE') => `| ${id} | x | | 1 | làm việc gì đó rõ ràng | ${status} |`

test('--trace nhiều bảng: mã có ở HƠN MỘT bảng thì không được báo "khớp" - --trace-strict LỖI, không có cờ thì NHẮC, kèm cách sửa', () => {
  /* Bài thi bug đề 9: mẫu CI chạy `parity-*.md --trace src --trace-strict`, scan đánh số M1.. lại từ đầu cho từng bảng.
     Bản cũ so TỪNG bảng với MỌI mã trong src: mã M2 của màn B thành "mồ côi" ở bảng màn A (đỏ oan), và mã M1 của màn B
     che dòng DONE M1 của màn A dù code màn A đã mất (xanh giả). */
  const shared = screens(
    { 'parity-a.md': [row('M1')], 'parity-b.md': [row('M1'), row('M2')] },
    { 'src/b.js': '// @parity: M1\n// @parity: M2\n' } // code màn A đã mất
  )
  const strict = runCliFull(...shared.files, '--trace', join(shared.dir, 'src'), '--trace-strict')
  assert.equal(strict.code, 1, strict.out)
  assert.match(strict.out, /LỖI .*M1.* có ở hơn một bảng/, strict.out)
  assert.match(strict.out, /--id-prefix/, 'câu báo phải chỉ cách sửa')
  assert.doesNotMatch(strict.out, /khớp hai chiều/, 'mã dùng chung thì không được nói khớp')
  assert.doesNotMatch(strict.out, /code mang mã M2 mà bảng không có/, 'M2 có ở bảng B - không phải mã mồ côi')
  const loose = runCliFull(...shared.files, '--trace', join(shared.dir, 'src'))
  assert.equal(loose.code, 0, loose.out)
  assert.match(loose.out, /NHẮC .*M1.* có ở hơn một bảng/, loose.out)
  assert.doesNotMatch(loose.out, /khớp hai chiều/)
  /* Mã mồ côi thật (không bảng nào có) vẫn là LỖI khi chạy nhiều bảng. */
  const orphan = screens({ 'parity-a.md': [row('A-1')], 'parity-b.md': [row('B-1')] }, { 'src/x.js': '// @parity: A-1\n// @parity: B-1\n// @parity: B-9\n' })
  const o = runCliFull(...orphan.files, '--trace', join(orphan.dir, 'src'))
  assert.equal(o.code, 1, o.out)
  assert.match(o.out, /code mang mã B-9 mà bảng không có dòng nào/)
})

test('mẫu CI vẫn dùng được: nhiều bảng, mỗi màn một tiền tố mã, đúng lệnh templates/parity-gate.yml -> thoát 0, "khớp hai chiều"', () => {
  const ok = screens(
    { 'parity-don.md': [row('DON-1')], 'parity-ds.md': [row('DS-1'), row('DS-2')] },
    { 'src/don.js': '// @parity: DON-1\n', 'src/ds.js': '// @parity: DS-1\n// @parity: DS-2\n' }
  )
  const r = runCliFull(...ok.files, '--trace', join(ok.dir, 'src'), '--trace-strict')
  assert.equal(r.code, 0, r.out)
  assert.equal(r.out.match(/khớp hai chiều/g)?.length, 2, r.out)
  /* Mẫu phải nói điều kiện đó ra - nếu không, dự án nhiều màn bật bước này là đỏ ngay. */
  assert.match(readFileSync(join(ROOT, 'templates', 'parity-gate.yml'), 'utf8'), /--id-prefix/)
})

test('--quiet: bảng đạt thì không in dòng thành công; NHẮC vẫn in và mang tên file; trợ giúp nói đúng điều đó', () => {
  /* Bài thi bug đề 9 (5 lượt độc lập): trợ giúp hứa "chỉ in khi có lỗi", script in "Mã truy vết: khớp hai chiều" (dòng
     THÀNH CÔNG) dưới --quiet; còn dòng NHẮC (cố ý in cả khi --quiet) đứng trơ trọi, không biết của bảng nào. */
  const dir = codeDir({ 'src/a.js': '// @parity: M2\n' })
  const clean = join(dir, 'parity-sach.md')
  writeFileSync(clean, table([DONE_ROW], { info: [TEST_RUN] }))
  const r = runCliFull(clean, '--quiet', '--trace', join(dir, 'src'))
  assert.equal(r.code, 0, r.out)
  assert.equal(r.out.trim(), '', `bảng đạt, không có NHẮC: --quiet không in gì\n${r.out}`)
  const remind = join(dir, 'parity-nhac.md')
  writeFileSync(remind, table([DONE_ROW]))
  const n = runCliFull(remind, '--quiet')
  assert.equal(n.code, 0, n.out)
  assert.match(n.out, /parity-nhac\.md[\s\S]*NHẮC/, `dòng NHẮC dưới --quiet phải đi sau tên file\n${n.out}`)
  const help = runCliFull('--help').out
  assert.doesNotMatch(help, /chỉ in khi có lỗi/)
  assert.match(help, /--quiet .*NHẮC/)
})

test('ô hành vi: chữ "x" trong một từ là chữ thật - chỉ dấu tick đứng riêng mới không tính', () => {
  /* Bài thi bug đề 9: lớp ký tự bỏ đi có `x` kèm cờ /i, nên mọi chữ x/X mất - "Xuất" còn 3 ký tự, dòng DONE bị báo "chỉ
     có một dấu gạch" (đỏ oan, câu báo sai sự thật). */
  const issues = (b) => parseParity(table([`| M1 | Nút | | 1 | ${b} | DONE |`])).issues.filter((i) => /cột hành vi/.test(i.message))
  for (const b of ['Xuất', 'xoay ngang', 'mở hộp Box']) assert.deepEqual(issues(b), [], b)
  for (const b of ['x', 'X', '✓', '×', 'x x', '- x -']) assert.equal(issues(b).length, 1, b)
})

test('đối số có * mà shell không mở rộng (PowerShell, cmd) vẫn khớp file - lệnh `parity-*.md` của README chạy được', () => {
  /* Vòng người ngoài v0.4: README và mẫu CI dặn `node scripts/check-parity.mjs parity-*.md`. PowerShell và cmd không
     mở rộng `*` cho lệnh ngoài, script nhận nguyên chuỗi và báo "không đọc được: ENOENT" - người dùng Windows không
     biết vì sao. runCliFull gọi không qua shell, nên `*` tới script nguyên như trên PowerShell. */
  const dir = mkdtempSync(join(tmpdir(), 'glob-'))
  writeFileSync(join(dir, 'parity-a.md'), table([DONE_ROW], { info: [TEST_RUN] }))
  writeFileSync(join(dir, 'parity-b.md'), table([DONE_ROW, '| M3 | c | | 3 | việc thứ ba | TODO |'], { info: [TEST_RUN] }))
  writeFileSync(join(dir, 'ghi-chu.md'), '# không phải bảng\n')
  const r = runCliFull(join(dir, 'parity-*.md'))
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /parity-a\.md/)
  assert.match(r.out, /parity-b\.md[\s\S]*còn 1 dòng TODO: M3/)
  assert.doesNotMatch(r.out, /ghi-chu\.md|ENOENT/)
  /* Mẫu không khớp file nào: vẫn đỏ (thoát 2), và nói đúng lý do. */
  const none = runCliFull(join(dir, 'khong-co-*.md'))
  assert.equal(none.code, 2, none.out)
  assert.match(none.out, /không có file nào khớp/)
})
