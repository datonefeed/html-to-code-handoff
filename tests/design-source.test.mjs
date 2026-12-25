import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

import { runImport, runVerify, isArtifactLink, safeRel, sha256, SOURCES_FILE } from '../scripts/design-source.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SCRIPT = join(ROOT, 'scripts', 'design-source.mjs')
const SCAN = join(ROOT, 'scripts', 'scan-design.mjs')

/*
 * Link trong bài kiểm được DỰNG lúc chạy từ một id ngẫu nhiên: repo công khai không chứa link
 * artifact nào, kể cả link giả (bài kiểm cuối file canh điều đó).
 */
const HOST = 'https://claude.ai'
const link = (code = false) => `${HOST}/${code ? 'code/' : ''}artifact/${randomUUID()}`

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'h2c-src-'))
  const from = join(dir, 'saved')
  mkdirSync(join(from, 'project'), { recursive: true })
  const files = {
    'project/A.html': '<!doctype html><title>A</title><button onclick="go()">Gửi duyệt</button>\n',
    'project/B.html': '<!doctype html><title>B - Đơn hàng</title>\n',
    'project/canvas.json': '{"order":["A.html","B.html"]}\n',
  }
  for (const [p, t] of Object.entries(files)) writeFileSync(join(from, p), t, 'utf8')
  const expect = Object.entries(files).map(([p, t]) => ({ path: p, sha256: sha256(Buffer.from(t, 'utf8')) }))
  return { dir, from, to: join(dir, 'design'), files, expect }
}

test('import: chép nguyên byte, đối chiếu đủ mã băm, ghi sổ nguồn verified: true', () => {
  const f = fixture()
  const src = link(true)
  const r = runImport({ from: f.from, to: f.to, source: src, expect: f.expect, force: false })
  assert.equal(r.code, 0, r.lines.join('\n'))
  for (const [p, t] of Object.entries(f.files)) assert.equal(readFileSync(join(f.to, p), 'utf8'), t)
  const book = JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8'))
  assert.equal(book.sources.length, 1)
  assert.equal(book.sources[0].source, src)
  assert.equal(book.sources[0].verified, true)
  assert.deepEqual(book.sources[0].files.map((x) => x.path), Object.keys(f.files).sort())
  assert.match(r.lines.join('\n'), /3\/3 file đối chiếu với nguồn báo - khớp cả 3/)
  assert.ok(book.sources[0].files.every((x) => x.verified === true))
  rmSync(f.dir, { recursive: true, force: true })
})

test('import: MỘT file lệch mã băm thì KHÔNG chép file nào, thoát 1', () => {
  const f = fixture()
  const expect = f.expect.map((e) => (e.path === 'project/B.html' ? { ...e, sha256: '0'.repeat(64) } : e))
  const r = runImport({ from: f.from, to: f.to, source: link(), expect, force: false })
  assert.equal(r.code, 1)
  assert.match(r.lines.join('\n'), /lệch mã băm: project\/B\.html/)
  assert.equal(existsSync(f.to), false, 'không được chép gì khi có file lệch')
  rmSync(f.dir, { recursive: true, force: true })
})

test('import: nguồn báo một file mà thư mục đã lưu không có → đỏ (file bị bỏ sót khi lưu)', () => {
  const f = fixture()
  const expect = [...f.expect, { path: 'project/C.html', sha256: 'a'.repeat(64) }]
  const r = runImport({ from: f.from, to: f.to, source: link(), expect, force: false })
  assert.equal(r.code, 1)
  assert.match(r.lines.join('\n'), /thiếu: project\/C\.html/)
  assert.equal(existsSync(f.to), false)
  rmSync(f.dir, { recursive: true, force: true })
})

test('import không --expect: vẫn chép nhưng NÓI RÕ chưa đối chiếu, sổ ghi verified: false', () => {
  const f = fixture()
  const r = runImport({ from: f.from, to: f.to, source: 'ban-xuat.zip', expect: [], force: false })
  assert.equal(r.code, 0)
  assert.match(r.lines.join('\n'), /NHẮC: chưa đối chiếu với mã băm/)
  const book = JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8'))
  assert.equal(book.sources[0].verified, false)
  rmSync(f.dir, { recursive: true, force: true })
})

test('--expect chỉ phủ MỘT PHẦN: file thừa ghi verified: false, nguồn không được nhãn "đã đối chiếu"', () => {
  // Kiểm độc lập M1, lỗi nặng A: bản đầu ghi verified: true cho cả nguồn, `verify` về sau báo
  // "Khớp" không một lời nhắc - trong khi file thừa có thể là bản cụt chưa ai đối chiếu.
  const f = fixture()
  const partial = f.expect.filter((e) => e.path !== 'project/B.html')
  const r = runImport({ from: f.from, to: f.to, source: 's', expect: partial, force: false })
  assert.equal(r.code, 0)
  assert.match(r.lines.join('\n'), /2\/3 file đối chiếu/)
  assert.match(r.lines.join('\n'), /CHƯA đối chiếu/)
  const book = JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8'))
  assert.equal(book.sources[0].verified, false)
  assert.deepEqual(book.sources[0].files.filter((x) => !x.verified).map((x) => x.path), ['project/B.html'])
  const v = runVerify({ to: f.to })
  assert.equal(v.code, 0, 'file chưa đổi từ lúc tải')
  assert.match(v.lines.join('\n'), /NHẮC: 1\/3 file lúc tải CHƯA đối chiếu/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('--expect lặp cùng đường dẫn không thổi phồng số file đã đối chiếu', () => {
  const f = fixture()
  const r = runImport({ from: f.from, to: f.to, source: 's', expect: [...f.expect, f.expect[0]], force: false })
  assert.match(r.lines.join('\n'), /3\/3 file đối chiếu/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('nguồn có SOURCES.JSON (khác hoa / thường) ở gốc → từ chối, kể cả --force: sổ nguồn không bị chép đè', () => {
  // Kiểm độc lập M1, lỗi nặng B: chặn chỉ so chữ thường; trên Windows `SOURCES.JSON` chép đè sổ
  // thật, mất mục của nguồn cũ, lệnh vẫn thoát 0.
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 'nguon-cu', expect: f.expect, force: false })
  const before = readFileSync(join(f.to, SOURCES_FILE), 'utf8')
  for (const [i, name] of ['sources.json', 'SOURCES.JSON', 'Sources.Json'].entries()) {
    const other = join(f.dir, `o${i}`)
    mkdirSync(other)
    writeFileSync(join(other, name), '{"v":1,"sources":[]}', 'utf8')
    const r = runImport({ from: other, to: f.to, source: 'nguon-moi', expect: [], force: true })
    assert.equal(r.code, 1, name)
    assert.match(r.lines.join('\n'), /trùng tên file sổ nguồn/)
  }
  assert.equal(readFileSync(join(f.to, SOURCES_FILE), 'utf8'), before, 'sổ nguồn phải còn nguyên')
  rmSync(f.dir, { recursive: true, force: true })
})

test('import KHÔNG ghi đè im lặng file đã sửa tay ở design/ - cần --force', () => {
  const f = fixture()
  assert.equal(runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false }).code, 0)
  writeFileSync(join(f.to, 'project/A.html'), 'sửa tay\n', 'utf8')
  const r = runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  assert.equal(r.code, 1)
  assert.match(r.lines.join('\n'), /KHÔNG chép: 1 file đã có/)
  assert.equal(readFileSync(join(f.to, 'project/A.html'), 'utf8'), 'sửa tay\n', 'bản sửa tay phải còn nguyên')
  const forced = runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: true })
  assert.equal(forced.code, 0)
  assert.equal(readFileSync(join(f.to, 'project/A.html'), 'utf8'), f.files['project/A.html'])
  assert.match(forced.lines.join('\n'), /--force: đã thay 1 file/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('import lần hai cùng nguồn: thay mục cũ, giữ nguồn khác; file y hệt không chép lại', () => {
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 'nguon-1', expect: f.expect, force: false })
  const other = join(f.dir, 'other')
  mkdirSync(other)
  writeFileSync(join(other, 'C.html'), '<title>C</title>\n', 'utf8')
  runImport({ from: other, to: f.to, source: 'nguon-2', expect: [], force: false })
  const again = runImport({ from: f.from, to: f.to, source: 'nguon-1', expect: f.expect, force: false })
  assert.match(again.lines.join('\n'), /chép 0, đã có y hệt 3/)
  const book = JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8'))
  assert.deepEqual(book.sources.map((s) => s.source).sort(), ['nguon-1', 'nguon-2'])
  rmSync(f.dir, { recursive: true, force: true })
})

test('import từ chối sổ nguồn hỏng thay vì ghi đè nó', () => {
  const f = fixture()
  mkdirSync(f.to)
  writeFileSync(join(f.to, SOURCES_FILE), '{ hỏng', 'utf8')
  const r = runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  assert.equal(r.code, 1)
  assert.equal(readFileSync(join(f.to, SOURCES_FILE), 'utf8'), '{ hỏng')
  rmSync(f.dir, { recursive: true, force: true })
})

test('verify: xanh khi khớp; đỏ đúng file đã đổi / đã mất', () => {
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  assert.equal(runVerify({ to: f.to }).code, 0)
  writeFileSync(join(f.to, 'project/A.html'), 'khác\n', 'utf8')
  rmSync(join(f.to, 'project/B.html'))
  const r = runVerify({ to: f.to })
  assert.equal(r.code, 1)
  const text = r.lines.join('\n')
  assert.match(text, /đã đổi so với lúc tải: project\/A\.html/)
  assert.match(text, /mất: project\/B\.html/)
  assert.match(text, /2\/3 file/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('verify: chưa có sổ, hoặc sổ không ghi file nào → đỏ, không "xanh vì không có gì"', () => {
  const dir = mkdtempSync(join(tmpdir(), 'h2c-src-'))
  assert.equal(runVerify({ to: dir }).code, 1)
  writeFileSync(join(dir, SOURCES_FILE), '{"v":1,"sources":[]}', 'utf8')
  const r = runVerify({ to: dir })
  assert.equal(r.code, 1)
  assert.match(r.lines.join('\n'), /không ghi file nào/)
  rmSync(dir, { recursive: true, force: true })
})

test('đường dẫn trong --expect / sổ nguồn không được thoát ra ngoài design/', () => {
  for (const bad of ['../x.html', '/etc/x', 'C:/x', 'a/../../x', 'a//b', '']) assert.equal(safeRel(bad), null, bad)
  assert.equal(safeRel('./project/A.html'), 'project/A.html')
  assert.equal(safeRel('project\\A.html'), 'project/A.html')
})

test('CLI: mã thoát 0 / 1 / 2 và --exit-zero', () => {
  const f = fixture()
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { cwd: f.dir, encoding: 'utf8' })
  const exp = f.expect.flatMap((e) => ['--expect', `${e.path}=${e.sha256}`])
  assert.equal(run('import', '--from', 'saved', '--source', 's', ...exp).status, 0)
  assert.equal(run('verify').status, 0)
  writeFileSync(join(f.dir, 'design', 'project', 'A.html'), 'khác\n')
  assert.equal(run('verify').status, 1)
  assert.equal(run('verify', '--exit-zero').status, 0)
  assert.equal(run('lam-gi-do').status, 2)
  assert.equal(run('import', '--expect', 'x').status, 2)
  assert.equal(run('import', '--from', 'saved', '--source', 's', '--bogus').status, 2)
  // Cờ đứng TRƯỚC tên lệnh vẫn được đọc - bản đầu coi đối số thứ nhất luôn là tên lệnh, nên
  // `--exit-zero import …` thoát 2 và `--help` báo "lệnh phải là import hoặc verify".
  assert.equal(run('--help').status, 0)
  assert.equal(run('--exit-zero', 'import', '--bogus').status, 0)
  assert.equal(run('--exit-zero', 'verify').status, 0)
  assert.equal(run('--to', 'design', 'verify').status, 1, 'design/A.html đã bị sửa ở trên → verify đỏ')
  rmSync(f.dir, { recursive: true, force: true })
})

test('nhận ra link thiết kế (cả dạng xem lẫn dạng bàn giao), không nhận nhầm file / link khác', () => {
  assert.equal(isArtifactLink(link()), true)
  assert.equal(isArtifactLink(link(true)), true)
  for (const s of ['design/a.html', `${HOST}/chat/${randomUUID()}`, `https://example.com/artifact/${randomUUID()}`, '']) {
    assert.equal(isArtifactLink(s), false, s)
  }
})

test('scan-design nhận link: chỉ đường đi tiếp, không báo "không đọc được file"', () => {
  const r = spawnSync(process.execPath, [SCAN, link(true)], { encoding: 'utf8' })
  assert.equal(r.status, 1)
  const text = r.stdout + r.stderr
  assert.match(text, /Đây là link thiết kế, không phải file/)
  assert.match(text, /design-source\.mjs import/)
  assert.doesNotMatch(text, /Không đọc được file/)
  const z = spawnSync(process.execPath, [SCAN, link(), '--exit-zero'], { encoding: 'utf8' })
  assert.equal(z.status, 0)
})

test('scan-design nhận thư mục: liệt kê từng màn .html, không quét bừa', () => {
  const f = fixture()
  const r = spawnSync(process.execPath, [SCAN, f.from], { encoding: 'utf8' })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /là thư mục/)
  assert.match(r.stderr, /project\/A\.html/)
  assert.match(r.stderr, /project\/B\.html/)
  rmSync(f.dir, { recursive: true, force: true })
})

/*
 * Ngoại lệ 3.7 (docs/decisions/0005): đường link là THỬ NGHIỆM, với điều kiện KHÔNG BAO GIỜ tạo bảng
 * đối chiếu từ dữ liệu thiếu mà không báo. Chốt ở script: scan-design ghi câu NHẮC vào chính bảng.
 */
const CHECK = join(ROOT, 'scripts', 'check-parity.mjs')
function scanTo(file, out) {
  const r = spawnSync(process.execPath, [SCAN, file, '--out', out], { encoding: 'utf8' })
  return { ...r, table: existsSync(out) ? readFileSync(out, 'utf8') : '' }
}

test('scan-design: file CHƯA đối chiếu mã băm → câu NHẮC nằm ngay trong bảng, bảng vẫn dùng được', () => {
  const f = fixture()
  // A.html có một nút → bảng có dòng; để A là file CHƯA đối chiếu.
  const partial = f.expect.filter((e) => e.path !== 'project/A.html')
  runImport({ from: f.from, to: f.to, source: 's', expect: partial, force: false })
  const bad = scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'parity-A.md'))
  assert.equal(bad.status, 0)
  assert.match(bad.table, /NHẮC - nguồn thiết kế chưa chắc đủ:\*\* file lúc tải CHƯA đối chiếu/)
  assert.match(bad.stderr, /Câu này đã ghi vào đầu bảng/)
  const chk = spawnSync(process.execPath, [CHECK, join(f.dir, 'parity-A.md'), '--allow-todo'], { encoding: 'utf8' })
  assert.equal(chk.status, 0, 'dòng NHẮC không được làm hỏng bảng: ' + chk.stdout + chk.stderr)
  const good = scanTo(join(f.to, 'project', 'B.html'), join(f.dir, 'parity-B.md'))
  assert.doesNotMatch(good.table, /nguồn thiết kế chưa chắc đủ/, 'file đã đối chiếu thì không nhắc')
  rmSync(f.dir, { recursive: true, force: true })
})

test('scan-design: file đã đổi sau khi tải / không có trong sổ / sổ hỏng → NHẮC trong bảng', () => {
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  writeFileSync(join(f.to, 'project', 'A.html'), '<title>A sửa dở</title>\n', 'utf8')
  assert.match(scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'p1.md')).table, /đã ĐỔI so với lúc tải/)
  writeFileSync(join(f.to, 'project', 'C.html'), '<title>C</title>\n', 'utf8')
  assert.match(scanTo(join(f.to, 'project', 'C.html'), join(f.dir, 'p2.md')).table, /không có trong sổ nguồn/)
  writeFileSync(join(f.to, SOURCES_FILE), '{ hỏng', 'utf8')
  assert.match(scanTo(join(f.to, 'project', 'B.html'), join(f.dir, 'p3.md')).table, /sổ nguồn sources\.json hỏng/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('scan-design: không có sổ, hoặc sources.json KHÁC khuôn của gói → không nhắc nhầm', () => {
  const f = fixture()
  const plain = scanTo(join(f.from, 'project', 'A.html'), join(f.dir, 'p0.md'))
  assert.doesNotMatch(plain.table, /nguồn thiết kế chưa chắc đủ/)
  writeFileSync(join(f.from, SOURCES_FILE), '{"name":"cấu hình khác của dự án","items":[1,2]}', 'utf8')
  const other = scanTo(join(f.from, 'project', 'A.html'), join(f.dir, 'p4.md'))
  // Đòi CÓ bảng thật: "không có câu NHẮC" mà không có bảng (script văng lỗi) thì cũng qua - đột biến đã lọt.
  assert.equal(other.status, 0, other.stderr)
  assert.match(other.table, /^# Bảng đối chiếu/)
  assert.doesNotMatch(other.table, /nguồn thiết kế chưa chắc đủ/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('scan-design gọi bằng đường dẫn TRẦN / ./ từ trong thư mục của file vẫn tìm ra sổ → có NHẮC', () => {
  // Kiểm độc lập M1 lượt 2, lỗi nặng: dirname('A.html') = '.', vòng tìm sổ dừng ngay, bảng không có NHẮC.
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 's', expect: [], force: false })
  const cwd = join(f.to, 'project')
  for (const arg of ['A.html', './A.html']) {
    const out = join(f.dir, 'bare.md')
    const r = spawnSync(process.execPath, [SCAN, arg, '--out', out], { cwd, encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.match(readFileSync(out, 'utf8'), /nguồn thiết kế chưa chắc đủ/, arg)
  }
  const j = spawnSync(process.execPath, [SCAN, 'A.html', '--json'], { cwd, encoding: 'utf8' })
  assert.match(JSON.parse(j.stdout).sourceWarning ?? '', /CHƯA đối chiếu/, '--json cũng phải mang cảnh báo')
  rmSync(f.dir, { recursive: true, force: true })
})

test('sổ nguồn nằm xa nhiều cấp (hơn 8) vẫn được tìm ra', () => {
  const f = fixture()
  const deep = join(f.from, 'project', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i')
  mkdirSync(deep, { recursive: true })
  writeFileSync(join(deep, 'D.html'), '<title>D</title><button onclick="x()">Gửi</button>', 'utf8')
  runImport({ from: f.from, to: f.to, source: 's', expect: [], force: false })
  const file = join(f.to, 'project', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'D.html')
  assert.match(scanTo(file, join(f.dir, 'deep.md')).table, /nguồn thiết kế chưa chắc đủ/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('nguồn chứa sources.json ở THƯ MỤC CON (mọi hoa / thường) → từ chối: sổ lồng không được che sổ thật', () => {
  // Kiểm độc lập M1 toàn nhánh, lỗi nặng: sổ lồng đúng khuôn ghi verified: true được chép vào design/sub/,
  // thành sổ gần nhất của file cạnh nó - bảng dựng từ file chưa đối chiếu mà không có câu NHẮC.
  const f = fixture()
  for (const [i, name] of ['sources.json', 'Sources.JSON'].entries()) {
    mkdirSync(join(f.from, 'sub' + i), { recursive: true })
    writeFileSync(join(f.from, 'sub' + i, name), '{"v":1,"sources":[]}', 'utf8')
    const r = runImport({ from: f.from, to: f.to, source: 's', expect: [], force: true })
    assert.equal(r.code, 1, name)
    assert.match(r.lines.join(' '), /trùng tên file sổ nguồn/)
    assert.equal(existsSync(f.to), false, 'không được chép gì')
    rmSync(join(f.from, 'sub' + i), { recursive: true, force: true })
  }
  rmSync(f.dir, { recursive: true, force: true })
})

test('sổ của gói bị hỏng khuôn (mất khoá v, sources không phải mảng) → bảng có NHẮC "sai khuôn"', () => {
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  const book = JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8'))
  delete book.v
  writeFileSync(join(f.to, SOURCES_FILE), JSON.stringify(book), 'utf8')
  assert.match(scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'nv.md')).table, /sai khuôn/)
  writeFileSync(join(f.to, SOURCES_FILE), '{"v":1,"sources":{}}', 'utf8')
  assert.match(scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'ns.md')).table, /sai khuôn/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('sổ chỉ còn "v" / khoá sai hoa thường → vẫn là sổ của gói, bảng NHẮC; sổ có BOM vẫn đọc được', () => {
  // Kiểm độc lập M1 lượt 2 (toàn nhánh): {"v":1}, {"v":1,"Sources":[]} bị coi là file khác của dự án - bảng không
  // NHẮC, trong khi import / verify coi chính file đó là sổ hỏng.
  const f = fixture()
  runImport({ from: f.from, to: f.to, source: 's', expect: f.expect, force: false })
  const good = readFileSync(join(f.to, SOURCES_FILE), 'utf8')
  for (const broken of ['{"v":1}', '{"v":1,"Sources":[]}', '{"v":1,"source":[]}']) {
    writeFileSync(join(f.to, SOURCES_FILE), broken, 'utf8')
    assert.match(scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'b.md')).table, /sai khuôn/, broken)
  }
  // BOM (Notepad, PowerShell 5.1): sổ đúng thì không được NHẮC oan "sổ hỏng".
  writeFileSync(join(f.to, SOURCES_FILE), String.fromCharCode(0xfeff) + good, 'utf8')
  assert.doesNotMatch(scanTo(join(f.to, 'project', 'A.html'), join(f.dir, 'bom.md')).table, /nguồn thiết kế chưa chắc đủ/)
  assert.equal(runVerify({ to: f.to }).code, 0, 'verify cũng đọc được sổ có BOM')
  rmSync(f.dir, { recursive: true, force: true })
})

test('sources.json lồng HAI cấp trong nguồn cũng bị từ chối', () => {
  const f = fixture()
  mkdirSync(join(f.from, 'a', 'b'), { recursive: true })
  writeFileSync(join(f.from, 'a', 'b', 'sources.json'), '{"v":1,"sources":[]}', 'utf8')
  const r = runImport({ from: f.from, to: f.to, source: 's', expect: [], force: true })
  assert.equal(r.code, 1)
  assert.match(r.lines.join(' '), /a\/b\/sources\.json/)
  rmSync(f.dir, { recursive: true, force: true })
})

/*
 * v0.4.1 - khóa chia sẻ. Link dán từ nút chia sẻ có dạng `<link>?sk=<khóa>#<trang>`, và link CÓ KHÓA thì
 * người ngoài tổ chức cũng mở được. v0.4.0 ghi nguyên link đó vào `design/sources.json` - file hay bị
 * commit. Khóa trong bài kiểm cũng dựng lúc chạy, không có khóa thật nào trong repo.
 */
const keyed = (base) => {
  const sk = `k${randomUUID().replaceAll('-', '')}`
  return { sk, url: `${base}?sk=${sk}#page-2` }
}

/** Dựng một sổ y như v0.4.0 để lại: chép file bằng import với nhãn trơn, rồi thay `source` của mục đó. */
function legacyBook(f, sources) {
  assert.equal(runImport({ from: f.from, to: f.to, source: 'tam', expect: f.expect, force: false }).code, 0)
  const p = join(f.to, SOURCES_FILE)
  const entry = JSON.parse(readFileSync(p, 'utf8')).sources[0]
  writeFileSync(p, JSON.stringify({ v: 1, sources: sources.map((s) => ({ ...entry, source: s })) }, null, 2), 'utf8')
  return p
}

test('import: bỏ phần ?… và #… của link thiết kế trước khi ghi sổ và trước khi in ra', () => {
  const f = fixture()
  const base = link(true)
  const { sk, url } = keyed(base)
  const r = runImport({ from: f.from, to: f.to, source: url, expect: f.expect, force: false })
  assert.equal(r.code, 0, r.lines.join('\n'))
  const raw = readFileSync(join(f.to, SOURCES_FILE), 'utf8')
  assert.equal(JSON.parse(raw).sources[0].source, base, 'sổ phải ghi link đã bỏ ?… và #…')
  for (const bad of [sk, 'sk=', '#page']) assert.ok(!raw.includes(bad), `sổ còn "${bad}"`)
  assert.ok(!r.lines.join('\n').includes(sk), 'màn hình còn khóa')
  // Qua CLI: cả stdout lẫn stderr, và cả nhánh lỗi (thiếu file nguồn báo trong --expect).
  const g = fixture()
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, 'import', '--from', 'saved', '--source', url, ...a], { cwd: g.dir, encoding: 'utf8' })
  const ok = run()
  assert.equal(ok.status, 0, ok.stderr)
  assert.ok(!(ok.stdout + ok.stderr).includes(sk), 'CLI in ra khóa')
  assert.ok(!readFileSync(join(g.to, SOURCES_FILE), 'utf8').includes(sk), 'CLI ghi khóa vào sổ')
  const bad = run('--expect', `project/Z.html=${'a'.repeat(64)}`)
  assert.equal(bad.status, 1)
  assert.ok(!(bad.stdout + bad.stderr).includes(sk), 'nhánh lỗi in ra khóa')
  rmSync(f.dir, { recursive: true, force: true })
  rmSync(g.dir, { recursive: true, force: true })
})

test('nguồn KHÔNG phải link claude.ai (nhãn, tên file) giữ nguyên, kể cả khi có ? hoặc #', () => {
  // Ở nhãn và tên file, phần sau ? / # là một phần của tên - cắt đi là gộp nhầm hai nguồn khác nhau.
  for (const s of ['ban-xuat#2.zip', 'thiet-ke?v=2']) {
    const f = fixture()
    assert.equal(runImport({ from: f.from, to: f.to, source: s, expect: f.expect, force: false }).code, 0)
    assert.equal(JSON.parse(readFileSync(join(f.to, SOURCES_FILE), 'utf8')).sources[0].source, s)
    rmSync(f.dir, { recursive: true, force: true })
  }
})

test('câu NHẮC về link nói đúng: link có khóa chia sẻ thì người ngoài tổ chức cũng mở được', () => {
  // v0.4.0 nói "link chỉ người cùng tổ chức được chia sẻ mới mở được" - sai với link có khóa.
  const f = fixture()
  const out = runImport({ from: f.from, to: f.to, source: keyed(link()).url, expect: f.expect, force: false }).lines.join('\n')
  assert.match(out, /link có khóa chia sẻ thì người ngoài tổ chức cũng mở được/i)
  assert.match(out, /đã bỏ phần \?… và #…/)
  assert.doesNotMatch(out, /chỉ người cùng tổ chức/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('verify: sổ cũ còn khóa trong link → NHẮC và chỉ cách gỡ, không in lại khóa; sổ sạch thì không nhắc', () => {
  const f = fixture()
  const base = link()
  const { sk, url } = keyed(base)
  const book = legacyBook(f, [url, 'nguon-khac'])
  const v = runVerify({ to: f.to })
  assert.equal(v.code, 0, 'file chưa đổi - khóa trong sổ là chuyện riêng, không làm đỏ phép đối chiếu file')
  const text = v.lines.join('\n')
  assert.match(text, /NHẮC: sổ nguồn còn 1 link có phần \?… \/ #…/)
  assert.match(text, /người ngoài tổ chức cũng mở được/)
  assert.ok(text.includes(base), 'phải chỉ ra mục nào (bằng link đã bỏ khóa)')
  assert.match(text, /chạy lại import cho thiết kế đó/)
  assert.match(text, /xoá từ dấu \? \(hoặc #\) tới hết link/)
  assert.match(text, /đổi khóa chia sẻ/)
  assert.ok(!text.includes(sk), 'verify in lại khóa')
  // File đã đổi (verify đỏ) thì vẫn phải nhắc.
  writeFileSync(join(f.to, 'project', 'A.html'), 'khác\n', 'utf8')
  const red = runVerify({ to: f.to })
  assert.equal(red.code, 1)
  assert.match(red.lines.join('\n'), /sổ nguồn còn 1 link có phần/)
  // Sổ sạch: không nhắc oan.
  writeFileSync(book, readFileSync(book, 'utf8').replace(url, base), 'utf8')
  writeFileSync(join(f.to, 'project', 'A.html'), f.files['project/A.html'], 'utf8')
  const clean = runVerify({ to: f.to })
  assert.equal(clean.code, 0)
  assert.doesNotMatch(clean.lines.join('\n'), /khóa chia sẻ/)
  rmSync(f.dir, { recursive: true, force: true })
})

test('import lại cùng thiết kế khi sổ cũ còn khóa → thay đúng mục đó, không tạo mục trùng, sổ hết khóa', () => {
  const f = fixture()
  const base = link(true)
  const a = keyed(base)
  const b = keyed(base)
  // v0.4.0 so nguyên chuỗi: cùng thiết kế, hai khóa khác nhau đã thành HAI mục.
  const book = legacyBook(f, [a.url, b.url, 'nguon-khac'])
  const r = runImport({ from: f.from, to: f.to, source: keyed(base).url, expect: f.expect, force: false })
  assert.equal(r.code, 0, r.lines.join('\n'))
  const raw = readFileSync(book, 'utf8')
  assert.deepEqual(JSON.parse(raw).sources.map((s) => s.source), ['nguon-khac', base])
  assert.ok(!raw.includes('sk='), 'sổ còn khóa')
  // Thiết kế KHÁC (id khác) là nguồn khác: thêm mục, không gộp nhầm.
  const other = link(true)
  runImport({ from: f.from, to: f.to, source: keyed(other).url, expect: f.expect, force: false })
  assert.deepEqual(JSON.parse(readFileSync(book, 'utf8')).sources.map((s) => s.source), ['nguon-khac', base, other])
  rmSync(f.dir, { recursive: true, force: true })
})

/* Luật "không link artifact có id trong repo" nằm ở bộ kiểm dùng chung (tests/lib/skill-suite.mjs). */

/*
 * docs/claude-code-features.md F58: tên máy chủ / công cụ đọc artifact CHƯA có trong tài liệu chính
 * thức (tài liệu chỉ nói "đưa URL cho Claude đọc"). Skill, agent, hook không được gọi đích danh chúng.
 */
test('skill / agent / hook không gọi đích danh công cụ đọc artifact chưa có trong tài liệu', () => {
  const tracked = execFileSync('git', ['-C', ROOT, 'ls-files', '-z', 'skills', 'agents', 'hooks', 'portable'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
  const re = /claude-artifacts|mcp__claude[_-]artifacts|\bread_artifact\b|\bget_artifact\b|\blist_files\b|\bread_file\b/
  const hits = tracked.filter((p) => re.test(readFileSync(join(ROOT, p), 'utf8')))
  assert.deepEqual(hits, [], `gọi đích danh công cụ chưa xác nhận trong: ${hits.join(', ')}`)
})
