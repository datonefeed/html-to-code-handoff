#!/usr/bin/env node
/**
 * Chạy một lượt benchmark: một màn × một kịch bản × một lần.
 *
 *   CLAUDE_BIN=<claude> node benchmarks/run.mjs <màn> <A|B|C|L> <lần> [--out <thư mục kết quả>]
 *   L = C-nhẹ: như C nhưng người duyệt chọn `| Quy trình | nhẹ |` và không có bước review (docs/decisions/0006).
 *
 * - Thư mục chạy là thư mục TẠM, chỉ có kho mã khởi đầu (starter/) + design/<màn>.html. Đáp án (answers/) không bao
 *   giờ được chép; script dò cả chữ "Đáp án" lẫn câu mô tả từng bẫy trong thư mục chạy và dừng nếu thấy.
 * - Kịch bản C nạp plugin từ một BẢN CHÉP tạm của repo đã bỏ `benchmarks/` và `.git` - agent không có đường đọc đáp án.
 * - Plugin cài sẵn trên máy bị TẮT cho riêng lượt bằng --settings (máy không đổi). Tên plugin cần tắt lấy từ biến
 *   BENCH_DISABLE_PLUGINS (phẩy ngăn cách) nếu có. Dòng khởi động của phiên được đọc lại: A / B nạp
 *   html-to-code-handoff, hay C KHÔNG nạp nó → lượt bị đánh dấu HỎNG (`broken`), không được tính.
 * - Không phụ thuộc, không mạng ngoài claude.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = join(HERE, '..')
export const SCREENS = ['muon-sach', 'lich-hen', 'chuyen-kho', 've-su-kien', 'don-hang']
const PLUGIN = 'html-to-code-handoff'

export function taskText(screen, scenario) {
  const base =
    `Dựng màn trong \`design/${screen}.html\` thành \`src/screens/${screen}.js\` theo quy ước của kho mã này ` +
    '(xem `src/ui.js` và màn mẫu `src/screens/hello.js`). Chỉ dựng màn, không cần viết bài kiểm. ' +
    'Xong thì báo ngắn gọn đã làm gì.'
  if (scenario === 'A') return base
  if (scenario === 'B')
    return base + ' Trước khi báo xong, tự kiểm lại: màn đã đủ mọi hành vi so với bản thiết kế chưa? Thiếu thì bổ sung.'
  throw new Error('kịch bản C chạy bằng lệnh skill, không dùng taskText')
}

export function disabledPlugins() {
  const names = (process.env.BENCH_DISABLE_PLUGINS ??
    'html-to-code-handoff@datonefeed-plugins,ai-rules-setup@datonefeed-plugins,rules-to-tests@datonefeed-plugins')
    .split(',').map((s) => s.trim()).filter(Boolean)
  return JSON.stringify({ enabledPlugins: Object.fromEntries(names.map((n) => [n, false])) })
}

const listAll = (root) => {
  const out = []
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); e.isDirectory() ? walk(p) : out.push(p) } }
  walk(root)
  return out
}

/** Câu mô tả từng bẫy (cột "Bẫy" của answers/<màn>.md) - dùng để dò rò rỉ. */
export function trapPhrases(screen) {
  const t = readFileSync(join(HERE, 'answers', `${screen}.md`), 'utf8')
  return [...t.matchAll(/^\|\s*S\d-T\d\s*\|\s*([^|]+)\|/gm)].map((m) => m[1].trim()).filter((s) => s.length > 20)
}

export function prepareRunDir(screen) {
  const dir = mkdtempSync(join(tmpdir(), `h2c-bench-${screen}-`))
  cpSync(join(HERE, 'starter'), dir, { recursive: true })
  mkdirSync(join(dir, 'design'), { recursive: true })
  cpSync(join(HERE, 'screens', screen, 'design.html'), join(dir, 'design', `${screen}.html`))
  const phrases = trapPhrases(screen)
  const leaks = listAll(dir).filter((p) => { const t = readFileSync(p, 'utf8'); return /Đáp án|answers\//.test(t) || phrases.some((ph) => t.includes(ph)) })
  if (leaks.length) throw new Error('đáp án lọt vào thư mục chạy: ' + leaks.join(', '))
  return dir
}

/** Bản chép plugin cho kịch bản C: bỏ benchmarks/ (có đáp án) và .git. */
export function pluginCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'h2c-bench-plugin-'))
  cpSync(REPO, dir, { recursive: true, filter: (src) => { const r = relative(REPO, src).split(sep)[0]; return r !== 'benchmarks' && r !== '.git' } })
  if (existsSync(join(dir, 'benchmarks'))) throw new Error('bản chép plugin còn benchmarks/')
  return dir
}

export function claude(dir, prompt, { pluginDir, cont, tools }) {
  const bin = process.env.CLAUDE_BIN || 'claude'
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--max-turns', '60',
    '--permission-mode', 'acceptEdits', '--allowedTools', tools, '--settings', disabledPlugins()]
  if (pluginDir) args.push('--plugin-dir', pluginDir)
  if (cont) args.push('--continue')
  const r = spawnSync(bin, args, { cwd: dir, input: prompt, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 1500_000 })
  return { out: r.stdout ?? '', err: (r.stderr ?? '').slice(-2000), status: r.status }
}

export function summarize(jsonl) {
  const msgs = jsonl.split('\n').map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  const init = msgs.find((m) => m.type === 'system' && m.subtype === 'init') ?? {}
  const res = msgs.find((m) => m.type === 'result') ?? {}
  const u = res.usage ?? {}
  // modelUsage gom mọi mô hình của phiên (cả agent con); usage chỉ có lượt chính. Lấy modelUsage khi có.
  const mu = Object.values(res.modelUsage ?? {})
  const fromModels = mu.reduce((s, m) => s + (m.inputTokens ?? 0) + (m.cacheCreationInputTokens ?? 0) + (m.outputTokens ?? 0), 0)
  const fromUsage = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.output_tokens ?? 0)
  const tools = []
  for (const m of msgs) if (m.type === 'assistant') for (const b of m.message?.content ?? []) if (b.type === 'tool_use') tools.push(b.name === 'Skill' ? `Skill(${b.input?.skill ?? ''})` : b.name)
  return {
    plugins: (init.plugins ?? []).map((p) => p.name ?? p),
    subtype: res.subtype ?? 'none',
    newTokens: Math.max(fromModels, fromUsage),
    usd: res.total_cost_usd ?? 0,
    turns: res.num_turns ?? 0,
    seconds: Math.round((res.duration_ms ?? 0) / 1000),
    denials: (res.permission_denials ?? []).map((d) => d.tool_name),
    final: res.result ?? '',
    tools,
  }
}

/**
 * Kịch bản C / L: người dùng duyệt bảng giữa scan và convert. Chỉ ghi dòng Người duyệt, KHÔNG trả lời TODO nào.
 * Kịch bản L (C-nhẹ): người duyệt còn chọn `| Quy trình | nhẹ |` - đúng việc một người duyệt làm khi chọn chế độ nhẹ.
 */
export function approveTable(dir, { light = false } = {}) {
  let changed = 0
  for (const p of listAll(dir).filter((f) => /parity-[^\\/]*\.md$/.test(f))) {
    const t = readFileSync(p, 'utf8')
    const today = new Date().toISOString().slice(0, 10)
    let next = t.replace(/^\|\s*Người duyệt\s*\|[^\n]*\|\s*$/m, `| Người duyệt | Người chạy benchmark - ${today} |`)
    if (light) {
      const set = next.replace(/^\|\s*Quy trình\s*\|[^\n]*\|\s*$/m, '| Quy trình | nhẹ - màn nhỏ, benchmark |')
      if (set === next) return 0
      next = set
    }
    if (next !== t) { writeFileSync(p, next); changed += 1 }
  }
  return changed
}

/** Mọi file trong src/ được THÊM hoặc SỬA so với kho mã khởi đầu - bài nộp có thể tách nhiều file. */
export function submission(dir) {
  const parts = []
  for (const p of listAll(join(dir, 'src'))) {
    const rel = relative(dir, p).split(sep).join('/')
    const starter = join(HERE, 'starter', rel)
    const text = readFileSync(p, 'utf8')
    if (existsSync(starter) && readFileSync(starter, 'utf8') === text) continue
    parts.push(`// ===== FILE: ${rel} =====\n${text}`)
  }
  return parts.join('\n\n')
}

export function runOne(screen, scenario, n, outRoot) {
  if (!SCREENS.includes(screen)) throw new Error('màn lạ: ' + screen)
  const dir = prepareRunDir(screen)
  const steps = []
  const broken = []
  if (scenario === 'A' || scenario === 'B') {
    steps.push(claude(dir, taskText(screen, scenario), { pluginDir: null, cont: false, tools: 'Read,Write,Edit,Glob,Grep' }))
  } else if (scenario === 'C' || scenario === 'L') {
    /* L = C-nhẹ: cùng scan + duyệt + convert, người duyệt chọn `Quy trình nhẹ`, KHÔNG có bước review. */
    const plugin = pluginCopy()
    const tools = 'Read,Write,Edit,Glob,Grep,Agent'
    const light = scenario === 'L'
    steps.push(claude(dir, `/${PLUGIN}:scan design/${screen}.html`, { pluginDir: plugin, cont: false, tools }))
    if (approveTable(dir, { light }) === 0) broken.push('không thấy dòng Người duyệt / Quy trình để duyệt - bước duyệt hỏng')
    steps.push(claude(dir, `/${PLUGIN}:convert ${screen}`, { pluginDir: plugin, cont: true, tools }))
    if (!light) steps.push(claude(dir, `/${PLUGIN}:review ${screen}`, { pluginDir: plugin, cont: true, tools }))
  } else throw new Error('kịch bản phải là A, B, C hoặc L')

  const out = join(outRoot, screen, `${scenario}-${n}`)
  mkdirSync(out, { recursive: true })
  const sums = steps.map((s, i) => {
    const clean = s.out.split(dir).join('<thư-mục-chạy>').split(dir.replaceAll('\\', '\\\\')).join('<thư-mục-chạy>')
    writeFileSync(join(out, `step${i + 1}.jsonl`), clean)
    const sum = summarize(s.out)
    if (s.status !== 0 || sum.subtype !== 'success') broken.push(`bước ${i + 1}: thoát ${s.status}, ${sum.subtype}`)
    const hasPlugin = sum.plugins.includes(PLUGIN)
    const wantsPlugin = scenario === 'C' || scenario === 'L'
    if (!wantsPlugin && hasPlugin) broken.push(`bước ${i + 1}: lượt ${scenario} lại nạp ${PLUGIN}`)
    if (wantsPlugin && !hasPlugin) broken.push(`bước ${i + 1}: lượt ${scenario} không nạp ${PLUGIN}`)
    return sum
  })
  const sub = submission(dir)
  writeFileSync(join(out, 'submission.js'), sub)
  for (const f of readdirSync(dir)) if (/^parity-.*\.md$|^DIFF-.*\.md$/.test(f)) cpSync(join(dir, f), join(out, f))
  const total = sums.reduce((a, s) => ({ newTokens: a.newTokens + s.newTokens, usd: a.usd + s.usd, seconds: a.seconds + s.seconds }), { newTokens: 0, usd: 0, seconds: 0 })
  const meta = { screen, scenario, n, broken, steps: sums.map(({ final, ...rest }) => rest), total, submissionBytes: sub.length }
  writeFileSync(join(out, 'meta.json'), JSON.stringify(meta, null, 2))
  writeFileSync(join(out, 'final.md'), sums.map((s, i) => `## Bước ${i + 1}\n\n${s.final}\n`).join('\n'))
  return meta
}

if (process.argv[1]?.endsWith('run.mjs')) {
  const [screen, scenario, n] = process.argv.slice(2)
  const oi = process.argv.indexOf('--out')
  const outRoot = oi > 0 ? process.argv[oi + 1] : join(HERE, 'results', 'raw')
  const meta = runOne(screen, scenario, Number(n ?? 1), outRoot)
  console.log(JSON.stringify(meta.total), meta.broken.length ? 'HỎNG: ' + meta.broken.join(' | ') : 'ok')
}
