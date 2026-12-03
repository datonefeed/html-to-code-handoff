import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  parseParity,
  checkContract,
  scanTraceCodes,
  compareTrace,
  CONTRACT,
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
  assert.equal(runCli(file), 1)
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
  assert.equal(runCli(writeTemp('missing.md', text)), 0)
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
  const found = scanTraceCodes(dir)
  assert.deepEqual([...found.keys()].sort(), ['BEH-7', 'M1', 'M2'])
  assert.ok(!found.has('M99'), 'file không phải code thì không quét')
  assert.ok(!found.has('M98'), 'node_modules phải bị bỏ qua')
})

test('mã truy vết: mã trong code mà bảng không có là LỖI', () => {
  const rows = [{ id: 'M1', status: 'DONE' }]
  const traces = new Map([['M1', [{ file: 'a.js', line: 1 }]], ['M99', [{ file: 'b.js', line: 2 }]]])
  const r = compareTrace(rows, traces)
  assert.deepEqual(r.orphanCodes.map((o) => o.id), ['M99'])
  assert.equal(r.untracedRows.length, 0)
})

test('mã truy vết: dòng DONE không có mã nào trong code là NHẮC', () => {
  const rows = [
    { id: 'M1', status: 'DONE' },
    { id: 'M2', status: 'DONE' },
  ]
  const r = compareTrace(rows, new Map([['M1', [{ file: 'a.js', line: 1 }]]]))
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
  const r = compareTrace(rows, new Map())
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
