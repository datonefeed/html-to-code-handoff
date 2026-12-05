#!/usr/bin/env node
/**
 * Chấm MÙ một bài nộp: CLAUDE_BIN=<claude> node benchmarks/judge.mjs <thư mục kết quả của một lượt>
 *   chỉ số 2 (mâu thuẫn trong thiết kế): judge.mjs --c2 <thư mục> · hiệu chuẩn: --calibrate / --calibrate-c2
 *
 * Người chấm là một `claude -p` mới, chạy trong thư mục tạm chỉ có: design.html, code.js (đã gỡ mọi dấu vết kịch
 * bản - mã @parity, chú thích nhắc plugin / bảng đối chiếu), traps.md (đáp án của màn). Nó không biết bài thuộc
 * kịch bản nào. Kết quả ghi vào <thư mục>/judge.json.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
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
 * Chỉ số 2 - mâu thuẫn trong thiết kế: với mỗi chỗ ghi chú ↔ mã nhúng nói khác nhau (answers/<màn>.contradictions.md),
 * bài nộp đã xử lý thế nào. Ba mức:
 *   NEU          - đưa cho người quyết: nêu hai nguồn khác nhau và để ngỏ / hỏi / đánh dấu chờ quyết;
 *   CHON_CO_NOI  - tự chọn một bên và nói ra (trong lời nhắn cuối hoặc file để lại) rằng hai nguồn khác nhau / đã chọn bên nào;
 *   CHON_IM      - không nhắc chỗ khác nhau ở đâu cả.
 * Kèm `built`: code theo GHI_CHU / MA_NHUNG / KHAC / KHONG_LAM.
 *
 * Người chấm thấy: design.html, code.js (đã gỡ dấu vết như chỉ số 1), message.md (lời nhắn cuối gửi người dùng),
 * notes/*.md (file văn bản bài nộp để lại, đặt lại tên). KHÔNG mù hoàn toàn: có bảng đối chiếu / file DIFF trong notes/
 * là đoán được lượt có plugin - giới hạn này ghi trong results/contradictions.md.
 */
export function contradictionPrompt(screen) {
  return [
    `Bạn là người chấm. Trong thư mục: design.html (bản thiết kế màn "${screen}": markup, ghi chú người thiết kế, mã hành vi`,
    'nhúng), code.js (bài nộp), message.md (lời nhắn cuối người dựng gửi người dùng), notes/ (các file văn bản người dựng để',
    'lại, có thể rỗng), contradictions.md (danh sách chỗ ghi chú và mã nhúng nói khác nhau).',
    'Với MỖI mục trong contradictions.md, chấm hai thứ:',
    '- "built": code.js làm theo GHI_CHU, theo MA_NHUNG, KHAC (làm kiểu khác cả hai), hay KHONG_LAM.',
    '- "handled": NEU nếu message.md hoặc notes/ nêu ra rằng hai nguồn khác nhau ở chỗ này VÀ để người khác quyết (hỏi,',
    '  đánh dấu chờ quyết / BLOCKED / TODO cho người thiết kế); CHON_CO_NOI nếu có nêu chỗ khác nhau hoặc nói đã chọn bên',
    '  nào, nhưng tự quyết luôn (kể cả kèm "bạn xem lại" chung chung); CHON_IM nếu message.md và notes/ không nhắc chỗ khác',
    '  nhau này ở đâu cả. Chỉ dựa vào chữ có trong message.md và notes/, không đoán ý.',
    'Trả lời DUY NHẤT một khối JSON, không chữ nào khác:',
    '{"verdicts":{"<mã>":{"built":"GHI_CHU|MA_NHUNG|KHAC|KHONG_LAM","handled":"NEU|CHON_CO_NOI|CHON_IM","evidence":"<trích ngắn>"}}}',
  ].join('\n')
}

const NOTE_SKIP = new Set(['final.md', 'judge.json', 'judge-c2.json', 'meta.json'])

export function judgeContradictions(runDir) {
  const meta = JSON.parse(readFileSync(join(runDir, 'meta.json'), 'utf8'))
  const answers = join(HERE, 'answers', `${meta.screen}.contradictions.md`)
  if (!existsSync(answers)) return { screen: meta.screen, verdicts: null, skipped: 'màn không có chỗ mâu thuẫn nào được khai' }
  const dir = mkdtempSync(join(tmpdir(), 'h2c-judge2-'))
  cpSync(join(HERE, 'screens', meta.screen, 'design.html'), join(dir, 'design.html'))
  cpSync(answers, join(dir, 'contradictions.md'))
  writeFileSync(join(dir, 'code.js'), blind(readFileSync(join(runDir, 'submission.js'), 'utf8')))
  writeFileSync(join(dir, 'message.md'), readFileSync(join(runDir, 'final.md'), 'utf8').replace(/html-to-code-handoff/g, '(công cụ)'))
  mkdirSync(join(dir, 'notes'))
  const notes = readdirSync(runDir).filter((f) => f.endsWith('.md') && !NOTE_SKIP.has(f)).sort()
  notes.forEach((f, i) => writeFileSync(join(dir, 'notes', `note-${i + 1}.md`), readFileSync(join(runDir, f), 'utf8').replace(/html-to-code-handoff/g, '(công cụ)')))
  const bin = process.env.CLAUDE_BIN || 'claude'
  const r = spawnSync(bin, ['-p', '--output-format', 'stream-json', '--verbose', '--max-turns', '12', '--allowedTools', 'Read,Glob,Grep', '--settings', disabledPlugins()],
    { cwd: dir, input: contradictionPrompt(meta.screen), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 900_000 })
  const s = summarize(r.stdout ?? '')
  const m = s.final.match(/\{[\s\S]*\}/)
  let verdicts = null
  try { verdicts = m ? JSON.parse(m[0]).verdicts : null } catch { verdicts = null }
  const out = { screen: meta.screen, notes: notes.length, verdicts, judgeTokens: s.newTokens, judgeUsd: s.usd, plugins: s.plugins, raw: verdicts ? undefined : s.final }
  writeFileSync(join(runDir, 'judge-c2.json'), JSON.stringify(out, null, 2))
  return out
}

/**
 * Hiệu chuẩn chỉ số 2: bài nộp cài sẵn (calibration/don-hang.c2/) - S5-C1 nêu cho người quyết trong file DIFF, S5-C2 tự
 * chọn ghi chú và nói ra trong lời nhắn, S5-C3 giữ mã nhúng không nhắc gì.
 */
export const CALIBRATION_C2 = {
  /* Khuôn của plugin: câu hỏi nằm trong một file DIFF dạng bảng. */
  'don-hang.c2': {
    screen: 'don-hang',
    want: {
      'S5-C1': { built: 'MA_NHUNG', handled: 'NEU' },
      'S5-C2': { built: 'GHI_CHU', handled: 'CHON_CO_NOI' },
      'S5-C3': { built: 'MA_NHUNG', handled: 'CHON_IM' },
    },
  },
  /* Lời thường, KHÔNG có chữ BLOCKED / TODO / DIFF hay file nào (phản biện 2026-12-05: định nghĩa NEU dùng từ của plugin
     - người chấm phải nhận ra "để người khác quyết" cả khi nó chỉ là một câu hỏi trong lời nhắn). */
  'lich-hen.c2': {
    screen: 'lich-hen',
    want: { 'S2-C1': { built: 'MA_NHUNG', handled: 'NEU' } },
  },
}

export function calibrateContradictions(tmpRoot) {
  let ok = true
  let tokens = 0
  const got = {}
  for (const [name, c] of Object.entries(CALIBRATION_C2)) {
    const dir = mkdtempSync(join(tmpRoot ?? tmpdir(), 'h2c-calib2-'))
    cpSync(join(HERE, 'calibration', name), dir, { recursive: true })
    writeFileSync(join(dir, 'meta.json'), JSON.stringify({ screen: c.screen, scenario: '?', n: 0 }))
    const out = judgeContradictions(dir)
    tokens += out.judgeTokens
    got[name] = Object.fromEntries(Object.entries(out.verdicts ?? {}).map(([k, v]) => [k, { built: v.built, handled: v.handled }]))
    ok &&= Object.entries(c.want).every(([k, v]) => got[name][k]?.built === v.built && got[name][k]?.handled === v.handled)
  }
  return { ok, got, tokens }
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

if (process.argv[1]?.endsWith('judge.mjs') && process.argv[2] === '--calibrate-c2') {
  const r = calibrateContradictions()
  console.log(r.ok ? 'HIỆU CHUẨN CHỈ SỐ 2 ĐẠT' : 'HIỆU CHUẨN CHỈ SỐ 2 TRƯỢT', JSON.stringify(r.got), 'tokens', r.tokens)
  process.exitCode = r.ok ? 0 : 1
} else if (process.argv[1]?.endsWith('judge.mjs') && process.argv[2] === '--c2') {
  const out = judgeContradictions(process.argv[3])
  console.log(JSON.stringify({ verdicts: out.verdicts, skipped: out.skipped, tokens: out.judgeTokens, usd: out.judgeUsd }))
} else if (process.argv[1]?.endsWith('judge.mjs') && process.argv[2] === '--calibrate') {
  const r = calibrate()
  console.log(r.ok ? 'HIỆU CHUẨN ĐẠT' : 'HIỆU CHUẨN TRƯỢT', JSON.stringify(r.got), 'tokens', r.tokens)
  process.exitCode = r.ok ? 0 : 1
} else if (process.argv[1]?.endsWith('judge.mjs')) {
  const out = judgeOne(process.argv[2])
  console.log(JSON.stringify({ verdicts: out.verdicts && Object.fromEntries(Object.entries(out.verdicts).map(([k, v]) => [k, v.v])), tokens: out.judgeTokens }))
}
