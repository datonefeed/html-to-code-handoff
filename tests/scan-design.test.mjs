import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { scanDesign, toMarkdown, hasFilledBehaviour, sourceLabel } from '../scripts/scan-design.mjs'
import { parseParity, checkContract, CONTRACT, readTestRun } from '../scripts/check-parity.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DESIGN = join(ROOT, 'examples', 'expense-claim', 'design', 'expense-claim.html')
const html = readFileSync(DESIGN, 'utf8')

test('bảng nhánh đọc đúng khoá MỨC NGOÀI, không đọc nhầm khoá lồng', () => {
  const { items } = scanDesign(html)
  const maps = items.filter((i) => i.kind === 'variant-map')
  const rowKind = maps.find((m) => m.label === 'rowKindConfig')

  assert.ok(rowKind, 'phải tìm thấy rowKindConfig')
  assert.deepEqual(rowKind.keys, ['FULL', 'CUT', 'OVER', 'REJECTED'])

  // Đây là lớp lỗi skill tồn tại để bắt: bảng 4 nhánh mà code chỉ phủ 3.
  assert.ok(rowKind.keys.includes('REJECTED'), 'nhánh dễ bị bỏ quên nhất phải có mặt')
})

test('nhánh con của một bảng KHÔNG được tính thành bảng riêng', () => {
  const { items } = scanDesign(html)
  const names = items.filter((i) => i.kind === 'variant-map').map((i) => i.label)
  for (const nested of ['FULL', 'CUT', 'OVER', 'REJECTED', 'DRAFT', 'PAID']) {
    assert.ok(!names.includes(nested), `${nested} là nhánh con, không phải bảng riêng`)
  }
  assert.deepEqual(names.sort(), ['rowKindConfig', 'statusConfig'])
})

test('dò được cờ phân quyền mà người thiết kế khai trong state demo', () => {
  const { items } = scanDesign(html)
  const demo = items.filter((i) => i.kind === 'demo-state').map((i) => i.label)
  assert.ok(demo.some((d) => d.startsWith('canEdit')), 'canEdit phải nằm trong state demo')
  assert.ok(demo.some((d) => d.startsWith('viewState')), 'viewState phải nằm trong state demo')
})

test('dò được câu hỏi lại của thao tác mất dữ liệu', () => {
  const { items } = scanDesign(html)
  const messages = items.filter((i) => i.kind === 'message').map((i) => i.label)
  assert.ok(
    messages.some((m) => m.includes('Bỏ toàn bộ thay đổi')),
    'câu hỏi lại khi bỏ thay đổi phải lọt vào bảng'
  )
})

test('dò được điều kiện nhắc tới quyền và trạng thái', () => {
  const { items } = scanDesign(html)
  const branches = items.filter((i) => i.kind === 'branch').map((i) => i.label)
  assert.ok(branches.length > 0, 'phải có ít nhất một điều kiện đáng kiểm')
  assert.ok(
    branches.some((b) => /canEdit|status|loading|length === 0/.test(b)),
    'điều kiện về quyền / trạng thái phải lọt vào bảng'
  )
})

test('mọi dòng có mã liên tiếp và duy nhất', () => {
  const { items } = scanDesign(html)
  const ids = items.map((i) => i.id)
  assert.deepEqual(new Set(ids).size, ids.length, 'mã dòng không được trùng')
  assert.deepEqual(ids[0], 'M1')
  assert.deepEqual(ids[ids.length - 1], `M${items.length}`)
})

test('file thiết kế KHÔNG có mã hành vi thì cảnh báo thẳng vào bảng', () => {
  const staticHtml = `
    <main>
      <h1>Màn tĩnh</h1>
      <label>Tên<input name="fullName" required /></label>
      <button type="button">Lưu</button>
    </main>`
  const result = scanDesign(staticHtml)
  assert.equal(result.hasBehaviourSource, false)

  const md = toMarkdown(result, 'static.html')
  assert.ok(
    md.includes('Không thấy mã hành vi nhúng'),
    'bảng phải nói rõ nghiệp vụ không nằm trong file này'
  )
  assert.ok(md.includes('fullName'), 'trường nhập vẫn phải được liệt kê')
})

test('bảng xuất ra có đủ khung bắt buộc', () => {
  const md = toMarkdown(scanDesign(html), 'expense-claim.html')
  assert.ok(md.includes('| Trạng thái |'), 'phải có cột Trạng thái')
  assert.ok(md.includes('Hành vi đúng phải là gì'), 'phải có cột ghi hành vi đúng')
  assert.ok(md.includes('## Danh sách lệch'), 'phải có mục Danh sách lệch')
  assert.ok(md.includes('## State đã chạy và xem tận mắt'), 'phải có danh sách state phải chạy')
  assert.ok(md.includes('| TODO |'), 'mọi dòng mới sinh phải ở trạng thái TODO')
})

test('bảng xuất ra có sẵn hai dòng chờ người ghi: Người duyệt và Chạy kiểm, ĐÚNG chỗ bộ đọc tìm', () => {
  /* Thiếu dòng `Chạy kiểm` thì người dùng không biết ghi bằng chứng ở đâu, và `--require-done` đỏ mà
     không có chỗ nào chỉ cách sửa. Bộ đọc chỉ nhận dòng ở phần ĐẦU file - nên đọc lại bằng chính nó. */
  const md = toMarkdown(scanDesign(html), 'expense-claim.html')
  assert.ok(md.includes('| Người duyệt | (chưa duyệt) |'))
  assert.ok(md.includes('| Chạy kiểm | (chưa chạy) |'))
  assert.equal(readTestRun(md), '(chưa chạy)', 'bộ đọc phải tìm thấy dòng Chạy kiểm do scan sinh ra')
})

test('bảng xuất ra có dòng Quy trình = đủ, đúng chỗ bộ đọc tìm - người duyệt đổi sang "nhẹ" nếu muốn', async () => {
  /* Sinh sẵn "đủ": thiếu quyết định thì đi đường soát nhiều hơn (docs/decisions/0006-che-do-nhe.md). */
  const { readProcess, processMode } = await import('../scripts/check-parity.mjs')
  const md = toMarkdown(scanDesign(html), 'expense-claim.html')
  assert.ok(md.includes('| Quy trình | đủ |'))
  assert.equal(readProcess(md), 'đủ')
  assert.equal(processMode(readProcess(md)), 'du')
})

test('ký tự gạch đứng trong nhãn không làm vỡ bảng markdown', () => {
  const tricky = `<main><button data-action="a|b">Lưu | Gửi</button></main>`
  const md = toMarkdown(scanDesign(tricky), 'tricky.html')

  assert.ok(md.includes('Lưu \\| Gửi'), 'gạch đứng trong nhãn phải được thoát')
  assert.ok(md.includes('a\\|b'), 'gạch đứng trong thuộc tính phải được thoát')

  const dataRow = md.split('\n').find((l) => l.startsWith('| M1 |'))
  assert.ok(dataRow, 'phải có dòng M1')
  // Đếm ô theo dấu | CHƯA thoát - đúng cách trình kết xuất markdown tách cột.
  const cells = dataRow.replace(/\\\|/g, '§').split('|').length
  assert.equal(cells, 8, 'dòng dữ liệu giữ nguyên 6 cột')
})

test('HỒI QUY: số dòng tính từ NỘI DUNG script, không tính từ thẻ mở', () => {
  /* Bản đầu lấy dòng của chuỗi `<script`, nên thẻ mở trải nhiều dòng (rất thường, vì thuộc tính
     khai state demo dài) làm MỌI số dòng trong script lệch đúng bằng chiều cao thẻ mở. Ở file mẫu
     là lệch 3. Skill bắt người dùng nộp "bằng chứng theo cặp dòng", nên số dòng sai làm hỏng đúng
     một nửa của cặp đó - và người dựng ví dụ đã phải sửa tay hơn 30 dòng vì lỗi này. */
  const { items } = scanDesign(html)
  const rowKind = items.find((i) => i.label === 'rowKindConfig')

  const realLine = html.split('\n').findIndex((l) => l.includes('const rowKindConfig')) + 1
  assert.ok(realLine > 0, 'file mẫu phải có rowKindConfig')
  assert.equal(rowKind.line, realLine, 'số dòng phải khớp file thật, không lệch')

  // Thẻ mở của file mẫu trải nhiều dòng - đúng ca đã làm lỗi lọt qua.
  const openTagLines = html.slice(0, html.indexOf('data-props')).split('\n').length
  assert.ok(openTagLines > 1, 'ví dụ phải giữ thẻ script trải nhiều dòng để ca này còn nghĩa')
})

test('HỒI QUY: bắt được điều kiện phân quyền dù tên hàm có hậu tố', () => {
  /* Bản đầu dùng `\bcanEdit\b` nên KHÔNG khớp `canEditPerm()` - tức bộ dò bỏ sót đúng cái bẫy mà
     skill quảng cáo to nhất. */
  const { items } = scanDesign(html)
  const branches = items.filter((i) => i.kind === 'branch')

  assert.ok(
    branches.some((b) => b.label.includes('canEditPerm')),
    'điều kiện quyền phải lọt vào bảng'
  )
  assert.ok(
    branches.filter((b) => b.label.includes('canEditPerm')).length >= 2,
    'kiểm quyền ở hai chỗ khác nhau là hai thứ phải dựng - không được gộp làm một'
  )
  assert.ok(
    branches.some((b) => b.label.includes('editableAmount')),
    'điều kiện khoá ô theo loại khoản chi phải lọt vào bảng'
  )
  assert.ok(
    branches.some((b) => /length === 0/.test(b.label)),
    'điều kiện khối rỗng phải lọt vào bảng'
  )
})

test('cột Mục giữ đủ dấu đóng ngoặc của điều kiện (v0.3.0 cắt ở `)` đầu tiên)', () => {
  const page =
    '<html><body><button>Gửi</button><script>\n' +
    'function onSubmit() {\n  if (!this.canSubmitPerm()) { return }\n' +
    "  if (status === 'draft' && (isOwner(user) || canApprove(user))) { send() }\n}\n" +
    '</script></body></html>'
  const labels = scanDesign(page).items.filter((i) => i.kind === 'branch').map((i) => i.label)
  assert.ok(labels.includes('!this.canSubmitPerm()'), labels.join(' | '))
  assert.ok(labels.includes("status === 'draft' && (isOwner(user) || canApprove(user))"), labels.join(' | '))
  /* Trên ví dụ thật: mọi điều kiện có ngoặc thì ngoặc cân. */
  for (const b of scanDesign(html).items.filter((i) => i.kind === 'branch')) {
    const open = (b.label.match(/\(/g) ?? []).length
    const close = (b.label.match(/\)/g) ?? []).length
    assert.equal(open, close, `ngoặc lệch: ${b.label}`)
  }
})

test('HỒI QUY: hàm giữ luật cũng được liệt kê, không chỉ hàm onXxx', () => {
  const names = scanDesign(html).items.filter((i) => i.kind === 'handler').map((i) => i.label)
  for (const fn of ['canEditPerm', 'isReadOnly', 'kindOf', 'validate', 'markDirty']) {
    assert.ok(names.includes(fn), `${fn} là chỗ nghiệp vụ nằm, phải có trong bảng`)
  }
  assert.ok(!names.includes('if'), 'từ khoá ngôn ngữ không phải hàm')
})

test('HỒI QUY: thông báo ghép chuỗi được nối lại, không cắt ở mảnh đầu', () => {
  const messages = scanDesign(html).items.filter((i) => i.kind === 'message').map((i) => i.label)
  assert.ok(
    messages.some((m) => m.includes('dòng chưa ghi lý do')),
    'câu ghép biến phải hiện đủ phần sau, không dừng ở "Còn "'
  )
  assert.ok(!messages.includes('Còn '), 'mảnh cụt trông như bộ dò hỏng, người ta sẽ xoá nhầm')
})

test('chú thích HTML bị gỡ khỏi bản kiểm kê', () => {
  const withComment = `
    <main>
      <!-- <button data-action="removed">Nút đã gỡ</button> -->
      <button data-action="kept">Nút còn lại</button>
    </main>`
  const labels = scanDesign(withComment).items.map((i) => i.label)
  assert.ok(labels.includes('Nút còn lại'))
  assert.ok(!labels.includes('Nút đã gỡ'), 'phần tử trong chú thích không còn trong thiết kế')
})

/* ------------------------------------------------------------------ HỒI QUY
 * Vòng duyệt độc lập (v0.2.0): `--out` GHI ĐÈ IM LẶNG một bảng đã điền tay.
 * Chạy lại Pha 1 sau khi thiết kế đổi là việc hoàn toàn tự nhiên, và nó xoá trắng cột
 * "Hành vi đúng phải là gì" - thứ đắt nhất trong cả quy trình.
 */
test('HỒI QUY: bảng CHƯA điền thì ghi đè được', () => {
  assert.equal(hasFilledBehaviour(toMarkdown(scanDesign(html), 'x.html')), false)
})

test('HỒI QUY: một dòng trạng thái thật là đã có công người, không được ghi đè', () => {
  const md = toMarkdown(scanDesign(html), 'x.html').replace('| TODO |', '| DONE |')
  assert.equal(hasFilledBehaviour(md), true)
})

test('HỒI QUY: dấu gạch trang trí KHÔNG tính là đã điền', () => {
  const md = toMarkdown(scanDesign(html), 'x.html').replace('|  | TODO |', '| - | TODO |')
  assert.equal(hasFilledBehaviour(md), false)
})

/* ------------------------------------------------------------------ HỒI QUY (v0.3.0)
 * Bộ sinh KHÔNG ghi dòng khai hợp đồng, trong khi bộ đọc đòi nó. Hệ quả: mọi bảng vừa sinh ra
 * đã bị chính công cụ của gói nhắc "thiếu khai hợp đồng" - công cụ tự mắng sản phẩm của mình.
 * Tìm ra bằng cách CHẠY THẬT một vòng trên một dự án mẫu, không bằng đọc code.
 */
test('HỒI QUY: bảng vừa sinh tự khai hợp đồng, bộ đọc không nhắc gì', () => {
  const md = toMarkdown(scanDesign(html), 'x.html')
  const found = parseParity(md).contract

  assert.equal(found, CONTRACT, 'bảng sinh ra phải có dòng | Hợp đồng | ' + CONTRACT + ' |')
  assert.equal(
    checkContract(found).level,
    null,
    'bộ đọc không được nhắc gì về hợp đồng trên bảng do chính bộ sinh tạo ra'
  )
})

test('HỒI QUY: bảng thông tin đầu file KHÔNG bị đọc nhầm thành bảng dòng', () => {
  /* Bảng thông tin cũng là bảng markdown hai cột. Đọc nhầm nó thành dòng kiểm kê thì số dòng
     sai, và mọi con số in ra sau đó đều lệch. */
  const md = toMarkdown(scanDesign(html), 'x.html')
  const ids = parseParity(md).rows.map((r) => r.id)
  assert.ok(ids.length > 0, 'phải đọc được dòng kiểm kê')
  assert.ok(
    ids.every((id) => /^M\d+$/.test(id)),
    'chỉ dòng M<n> mới là dòng kiểm kê, bảng thông tin không được lọt vào: ' + ids.join(', ')
  )
})

test('Nguồn thiết kế ghi ĐƯỜNG DẪN tương đối, không chỉ tên file', () => {
  /* Hai màn trùng tên ở hai thư mục cho ra hai bảng khai cùng một nguồn - không phân biệt được.
     Một người dùng thử độc lập chỉ ra. Dùng cwd giả để bài kiểm chạy như nhau trên mọi máy. */
  const cwd = join(ROOT, 'examples')
  assert.equal(sourceLabel('admin/danh-sach.html', cwd), 'admin/danh-sach.html')
  assert.equal(sourceLabel(join(cwd, 'kho', 'danh-sach.html'), cwd), 'kho/danh-sach.html', 'đường dẫn tuyệt đối trong cwd -> tương đối, gạch xuôi')
  assert.notEqual(sourceLabel('admin/danh-sach.html', cwd), sourceLabel('kho/danh-sach.html', cwd))
  assert.equal(sourceLabel('../ngoai/x.html', cwd), '../ngoai/x.html', 'ngoài cwd thì giữ nguyên như người dùng gõ')
})

/* ------------------------------------------- bài thi bug nội bộ 2026-12-24: mất dữ liệu khi chạy lại scan */

const ROW_HEAD = '| # | Mục | Chi tiết dò được | Dòng | Hành vi đúng phải là gì | Trạng thái |'

test('HỒI QUY: bảng điền tay có THÊM CỘT ở cuối vẫn là đã điền - đọc cột theo TÊN, không theo vị trí', () => {
  /* references/existing-screen.md cho thêm cột ở đâu cũng được. Bản cũ lấy ô cuối làm trạng thái, ô áp chót làm hành
     vi, nên bảng có cột "Ghi chú" bị coi là chưa điền và bị ghi đè. */
  const md = `${ROW_HEAD.replace(' |', ' |').replace('| Trạng thái |', '| Trạng thái | Ghi chú |')}\n|---|---|---|---|---|---|---|\n` +
    '| M1 | Lưu | x | 1 | Bấm Lưu thì gửi form | DONE | xem lại |\n'
  assert.equal(hasFilledBehaviour(md), true)
})

test('HỒI QUY: dòng có hành vi điền tay mà ô trạng thái để TRỐNG vẫn là đã điền', () => {
  const md = `${ROW_HEAD}\n|---|---|---|---|---|---|\n| M1 | Lưu | x | 1 | Bấm Lưu thì gửi form |  |\n`
  assert.equal(hasFilledBehaviour(md), true)
  /* Trạng thái lạ do người gõ (scan chỉ sinh TODO), dù cột hành vi còn trống, cũng là đã có công người. */
  const custom = `${ROW_HEAD}\n|---|---|---|---|---|---|\n| M1 | Lưu | x | 1 |  | đang làm |\n`
  assert.equal(hasFilledBehaviour(custom), true)
})

test('HỒI QUY: chạy lại scan KHÔNG có --force trên bảng điền tay có thêm cột - chữ người điền phải còn nguyên', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scan-ghi-de-'))
  const out = join(dir, 'parity-x.md')
  const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'scan-design.mjs'), DESIGN, '--out', out], { encoding: 'utf8' })
  run()
  const filled = readFileSync(out, 'utf8')
    .replace('| Hành vi đúng phải là gì | Trạng thái |', '| Hành vi đúng phải là gì | Trạng thái | Ghi chú |')
    .replace(/^(\|---\|[^\n]*)$/m, (m) => (m.split('|').length - 2 === 6 ? m + '---|' : m))
    .replace(/^(\| M1 \|.*?)\|\s*\|\s*TODO\s*\|\s*$/m, '$1| CÔNG NGƯỜI ĐIỀN | DONE | xem lại |')
  assert.match(filled, /CÔNG NGƯỜI ĐIỀN/, 'dựng bảng thử chưa đúng')
  writeFileSync(out, filled)
  run()
  assert.match(readFileSync(out, 'utf8'), /CÔNG NGƯỜI ĐIỀN/, 'scan đã ghi đè bảng điền tay')
})
