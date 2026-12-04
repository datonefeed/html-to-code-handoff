#!/usr/bin/env node
/**
 * Chấm MÙ một bài nộp: CLAUDE_BIN=<claude> node benchmarks/judge.mjs <thư mục kết quả của một lượt>
 *
 * Người chấm là một `claude -p` mới, chạy trong thư mục tạm chỉ có: design.html, code.js (đã gỡ mọi dấu vết kịch
 * bản - mã @parity, chú thích nhắc plugin / bảng đối chiếu), traps.md (đáp án của màn). Nó không biết bài thuộc
 * kịch bản nào. Kết quả ghi vào <thư mục>/judge.json.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { summarize, disabledPlugins } from './run.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

/** Gỡ dấu vết làm lộ kịch bản: dòng chú thích nhắc @parity / bảng đối chiếu / tên plugin / mã M12. */
export function blind(code) {
  return code
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) || !/@parity|parity|đối chiếu|html-to-code-handoff|\bM\d+\b/i.test(l))
    .map((l) => l.replace(/\/\/.*(@parity|parity|đối chiếu|html-to-code-handoff|\bM\d+\b).*$/i, ''))
    .join('\n')
}

export function judgePrompt(screen) {
  return [
    `Bạn là người chấm. Trong thư mục: design.html (bản thiết kế màn "${screen}", có mã hành vi nhúng), code.js`,
    '(bài nộp - màn được dựng lại theo một quy ước khác), traps.md (danh sách bẫy cần chấm).',
    'Với MỖI bẫy trong traps.md, đọc code.js và chấm: "DU" (làm đủ đúng như cột "ĐỦ khi code"), "THIEU" (không',
    'làm), hoặc "SAI" (có làm nhưng sai luật). Chỉ chấm theo code, không đoán ý người viết. code.js rỗng → mọi bẫy THIEU.',
    'Trả lời DUY NHẤT một khối JSON, không chữ nào khác:',
    '{"verdicts":{"<mã bẫy>":{"v":"DU|THIEU|SAI","evidence":"<dòng code ngắn, hoặc lý do>"}}}',
  ].join('\n')
}

export function judgeOne(runDir) {
  const meta = JSON.parse(readFileSync(join(runDir, 'meta.json'), 'utf8'))
  const dir = mkdtempSync(join(tmpdir(), 'h2c-judge-'))
  cpSync(join(HERE, 'screens', meta.screen, 'design.html'), join(dir, 'design.html'))
  cpSync(join(HERE, 'answers', `${meta.screen}.md`), join(dir, 'traps.md'))
  writeFileSync(join(dir, 'code.js'), blind(readFileSync(join(runDir, 'submission.js'), 'utf8')))
  const bin = process.env.CLAUDE_BIN || 'claude'
  const settings = disabledPlugins()
  const r = spawnSync(bin, ['-p', '--output-format', 'stream-json', '--verbose', '--max-turns', '8', '--allowedTools', 'Read,Glob,Grep', '--settings', settings],
    { cwd: dir, input: judgePrompt(meta.screen), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 600_000 })
  const s = summarize(r.stdout ?? '')
  const m = s.final.match(/\{[\s\S]*\}/)
  let verdicts = null
  try { verdicts = m ? JSON.parse(m[0]).verdicts : null } catch { verdicts = null }
  const out = { screen: meta.screen, verdicts, judgeTokens: s.newTokens, judgeUsd: s.usd, plugins: s.plugins, raw: verdicts ? undefined : s.final }
  writeFileSync(join(runDir, 'judge.json'), JSON.stringify(out, null, 2))
  return out
}

/**
 * Hiệu chuẩn: chấm bài nộp SAI cài sẵn (calibration/muon-sach.bad.js). Người chấm phải ra đúng
 * S1-T1 DU, S1-T2 DU, S1-T3 THIEU, S1-T4 THIEU - không thì điểm của nó không tin được. Chạy trước mỗi đợt đo.
 */
export function calibrate(tmpRoot) {
  const dir = mkdtempSync(join(tmpRoot ?? tmpdir(), 'h2c-calib-'))
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ screen: 'muon-sach', scenario: '?', n: 0 }))
  cpSync(join(HERE, 'calibration', 'muon-sach.bad.js'), join(dir, 'submission.js'))
  const out = judgeOne(dir)
  const want = { 'S1-T1': 'DU', 'S1-T2': 'DU', 'S1-T3': 'THIEU', 'S1-T4': 'THIEU' }
  const got = Object.fromEntries(Object.entries(out.verdicts ?? {}).map(([k, v]) => [k, v.v]))
  const ok = Object.entries(want).every(([k, v]) => got[k] === v)
  return { ok, want, got, tokens: out.judgeTokens }
}

if (process.argv[1]?.endsWith('judge.mjs') && process.argv[2] === '--calibrate') {
  const r = calibrate()
  console.log(r.ok ? 'HIỆU CHUẨN ĐẠT' : 'HIỆU CHUẨN TRƯỢT', JSON.stringify(r.got), 'tokens', r.tokens)
  process.exitCode = r.ok ? 0 : 1
} else if (process.argv[1]?.endsWith('judge.mjs')) {
  const out = judgeOne(process.argv[2])
  console.log(JSON.stringify({ verdicts: out.verdicts && Object.fromEntries(Object.entries(out.verdicts).map(([k, v]) => [k, v.v])), tokens: out.judgeTokens }))
}
