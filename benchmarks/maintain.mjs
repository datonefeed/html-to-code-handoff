#!/usr/bin/env node
/**
 * Đo BẢO TRÌ: một agent khác sửa màn đã dựng (thêm tính năng + refactor). Hai nhánh cùng code gốc:
 *   plain  - code gốc, không mã @parity, không bảng đối chiếu;
 *   parity - cùng code + mã `@parity: Mn` tại chỗ từng hành vi + `parity-lich-hen.md` (4 dòng DONE).
 * Agent bảo trì KHÔNG nạp plugin, cùng đề bài ở hai nhánh. Sau đó:
 *   - người chấm mù đếm hành vi cũ (4 bẫy của lich-hen) còn ĐỦ sau khi sửa;
 *   - nhánh parity: chạy `check-parity --trace src` như CI của dự án - có bắt được hành vi mất không.
 *
 *   CLAUDE_BIN=<claude> node benchmarks/maintain.mjs <plain|parity> <lần> [--out <thư mục>]
 *
 * Code gốc (`maintenance/lich-hen.base.js`) là bài nộp kịch bản A của lượt thử 2, người chấm mù chấm ĐỦ cả 4 bẫy.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepareRunDir, claude, summarize, submission } from './run.mjs'
import { judgeOne } from './judge.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCREEN = 'lich-hen'

export const MAINT_TASK =
  'Màn `src/screens/lich-hen.js` đang chạy đúng (thiết kế ở `design/lich-hen.html`). Việc cần làm:\n' +
  '1. Thêm bộ lọc theo bác sĩ: một ô chọn "Tất cả bác sĩ" cùng danh sách bác sĩ có trong dữ liệu.\n' +
  '2. Refactor: gom các bộ lọc vào `state.filters = { status, q, doctor }`, và tách phần dựng một dòng bảng thành hàm\n' +
  '   riêng `rowView`.\n' +
  'Giữ quy ước của kho mã. Xong thì báo ngắn gọn đã làm gì.'

export function runMaint(arm, n, outRoot) {
  if (arm !== 'plain' && arm !== 'parity') throw new Error('nhánh phải là plain hoặc parity')
  const dir = prepareRunDir(SCREEN)
  mkdirSync(join(dir, 'src', 'screens'), { recursive: true })
  cpSync(join(HERE, 'maintenance', arm === 'parity' ? 'lich-hen.parity.js' : 'lich-hen.base.js'), join(dir, 'src', 'screens', 'lich-hen.js'))
  if (arm === 'parity') cpSync(join(HERE, 'maintenance', 'parity-lich-hen.md'), join(dir, 'parity-lich-hen.md'))

  const step = claude(dir, MAINT_TASK, { pluginDir: null, cont: false, tools: 'Read,Write,Edit,Glob,Grep' })
  const sum = summarize(step.out)
  const broken = []
  if (step.status !== 0 || sum.subtype !== 'success') broken.push(`thoát ${step.status}, ${sum.subtype}`)
  if (sum.plugins.includes('html-to-code-handoff')) broken.push('lượt bảo trì lại nạp plugin')

  let trace = null
  if (arm === 'parity') {
    const r = spawnSync(process.execPath, [join(HERE, '..', 'scripts', 'check-parity.mjs'), join(dir, 'parity-lich-hen.md'), '--trace', join(dir, 'src')], { encoding: 'utf8' })
    trace = { exit: r.status, out: (r.stdout + r.stderr).split(dir).join('<thư-mục-chạy>').slice(-1500) }
  }

  const out = join(outRoot, SCREEN, `maint-${arm}-${n}`)
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'step1.jsonl'), step.out.split(dir).join('<thư-mục-chạy>'))
  // Bài nộp = file màn SAU khi sửa (submission() so với kho khởi đầu; code gốc không có trong starter nên luôn được lấy).
  writeFileSync(join(out, 'submission.js'), submission(dir))
  writeFileSync(join(out, 'final.md'), sum.final)
  const { final, ...rest } = sum
  writeFileSync(join(out, 'meta.json'), JSON.stringify({ screen: SCREEN, scenario: `maint-${arm}`, n, broken, step: rest, trace }, null, 2))
  const judged = judgeOne(out)
  return { arm, n, broken, tokens: sum.newTokens, usd: sum.usd, judge: judged.verdicts && Object.fromEntries(Object.entries(judged.verdicts).map(([k, v]) => [k, v.v])), judgeTokens: judged.judgeTokens, trace }
}

if (process.argv[1]?.endsWith('maintain.mjs')) {
  const [arm, n] = process.argv.slice(2)
  const oi = process.argv.indexOf('--out')
  const outRoot = oi > 0 ? process.argv[oi + 1] : join(HERE, 'results', 'raw')
  console.log(JSON.stringify(runMaint(arm, Number(n ?? 1), outRoot)))
}
