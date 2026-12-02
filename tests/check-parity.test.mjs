import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { parseParity } from '../scripts/check-parity.mjs'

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
