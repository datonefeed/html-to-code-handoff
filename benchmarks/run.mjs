#!/usr/bin/env node
/**
 * Chạy một lượt benchmark: một màn × một kịch bản × một lần.
 *
 *   CLAUDE_BIN=<đường dẫn claude> node benchmarks/run.mjs <màn> <A|B|C> <lần> [--out <thư mục kết quả>]
 *
 * - Thư mục chạy là thư mục TẠM, chỉ có: kho mã khởi đầu (starter/) + design/<màn>.html. Đáp án (answers/) không
 *   bao giờ được chép; script kiểm lại bằng máy trước khi chạy và dừng nếu thấy dấu vết đáp án.
 * - Plugin cài sẵn trên máy bị TẮT cho riêng lượt này bằng --settings (không đổi cấu hình máy). Kịch bản C nạp
 *   plugin từ chính repo này bằng --plugin-dir. Danh sách plugin thật sự được nạp đọc từ dòng khởi động của phiên
 *   (stream-json) và ghi vào kết quả - lượt A / B có plugin html-to-code-handoff là lượt HỎNG.
 * - Không mạng ngoài claude, không phụ thuộc.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = join(HERE, '..')
const SCREENS = ['muon-sach', 'lich-hen', 'chuyen-kho', 've-su-kien']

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

/** Plugin cài sẵn trên máy: tắt cho riêng lượt này. */
function settingsJson() {
  return JSON.stringify({
    enabledPlugins: {
      'html-to-code-handoff@datonefeed-plugins': false,
      'ai-rules-setup@datonefeed-plugins': false,
      'rules-to-tests@datonefeed-plugins': false,
    },
  })
}

export function prepareRunDir(screen) {
  const dir = mkdtempSync(join(tmpdir(), `h2c-bench-${screen}-`))
  cpSync(join(HERE, 'starter'), dir, { recursive: true })
  mkdirSync(join(dir, 'design'), { recursive: true })
  cpSync(join(HERE, 'screens', screen, 'design.html'), join(dir, 'design', `${screen}.html`))
  // Kiểm bằng máy: không file nào mang dấu vết đáp án.
  const leaks = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/Đáp án|answers\//.test(readFileSync(p, 'utf8'))) leaks.push(p)
    }
  }
  walk(dir)
  if (leaks.length) throw new Error('đáp án lọt vào thư mục chạy: ' + leaks.join(', '))
  return dir
}

function claude(dir, prompt, { plugin, cont, tools }) {
  const bin = process.env.CLAUDE_BIN || 'claude'
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--max-turns', '60',
    '--permission-mode', 'acceptEdits', '--allowedTools', tools, '--settings', settingsJson()]
  if (plugin) args.push('--plugin-dir', PLUGIN_ROOT)
  if (cont) args.push('--continue')
  const r = spawnSync(bin, args, { cwd: dir, input: prompt, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 1500_000 })
  return { out: r.stdout ?? '', err: r.stderr ?? '', status: r.status }
}

export function summarize(jsonl) {
  const msgs = jsonl.split('\n').map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  const init = msgs.find((m) => m.type === 'system' && m.subtype === 'init') ?? {}
  const res = msgs.find((m) => m.type === 'result') ?? {}
  const u = res.usage ?? {}
  const tools = []
  for (const m of msgs) if (m.type === 'assistant') for (const b of m.message?.content ?? []) if (b.type === 'tool_use') tools.push(b.name === 'Skill' ? `Skill(${b.input?.skill ?? ''})` : b.name)
  return {
    plugins: (init.plugins ?? []).map((p) => p.name ?? p),
    newTokens: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.output_tokens ?? 0),
    cacheRead: u.cache_read_input_tokens ?? 0,
    usd: res.total_cost_usd ?? 0,
    turns: res.num_turns ?? 0,
    seconds: Math.round((res.duration_ms ?? 0) / 1000),
    denials: (res.permission_denials ?? []).map((d) => d.tool_name),
    final: res.result ?? '',
    tools,
  }
}

/**
 * Kịch bản C: người dùng thật duyệt bảng giữa `scan` và `convert` (luật của plugin - `convert` từ chối bảng chưa
 * duyệt; lượt chạy thử đầu tiên dừng đúng ở đó). Script đóng vai người duyệt ở mức TỐI THIỂU: chỉ ghi dòng Người
 * duyệt, KHÔNG trả lời câu hỏi TODO nào - để C không được hưởng thêm thông tin mà A / B không có.
 */
export function approveTable(dir, screen) {
  const candidates = readdirSync(dir).filter((f) => /^parity-.*\.md$/.test(f))
  for (const f of candidates) {
    const p = join(dir, f)
    const t = readFileSync(p, 'utf8')
    const today = new Date().toISOString().slice(0, 10)
    const next = t.replace(/^\|\s*Người duyệt\s*\|[^\n]*\|\s*$/m, `| Người duyệt | Người chạy benchmark - ${today} |`)
    if (next !== t) writeFileSync(p, next)
  }
  return candidates
}

export function runOne(screen, scenario, n, outRoot) {
  if (!SCREENS.includes(screen)) throw new Error('màn lạ: ' + screen)
  const dir = prepareRunDir(screen)
  const steps = []
  if (scenario === 'A' || scenario === 'B') {
    steps.push(claude(dir, taskText(screen, scenario), { plugin: false, cont: false, tools: 'Read,Write,Edit,Glob,Grep' }))
  } else if (scenario === 'C') {
    const tools = 'Read,Write,Edit,Glob,Grep,Agent'
    steps.push(claude(dir, `/html-to-code-handoff:scan design/${screen}.html`, { plugin: true, cont: false, tools }))
    approveTable(dir, screen)
    steps.push(claude(dir, `/html-to-code-handoff:convert ${screen}`, { plugin: true, cont: true, tools }))
    steps.push(claude(dir, `/html-to-code-handoff:review ${screen}`, { plugin: true, cont: true, tools }))
  } else throw new Error('kịch bản phải là A, B hoặc C')

  const out = join(outRoot, screen, `${scenario}-${n}`)
  mkdirSync(out, { recursive: true })
  const sums = steps.map((s, i) => {
    writeFileSync(join(out, `step${i + 1}.jsonl`), s.out.replaceAll(dir.replaceAll('\\', '\\\\'), '<thư-mục-chạy>').replaceAll(dir, '<thư-mục-chạy>'))
    return summarize(s.out)
  })
  const sub = join(dir, 'src', 'screens', `${screen}.js`)
  writeFileSync(join(out, 'submission.js'), existsSync(sub) ? readFileSync(sub, 'utf8') : '')
  for (const f of readdirSync(dir)) if (/^parity-.*\.md$|^DIFF-.*\.md$/.test(f)) cpSync(join(dir, f), join(out, f))
  const total = sums.reduce((a, s) => ({ newTokens: a.newTokens + s.newTokens, usd: a.usd + s.usd, seconds: a.seconds + s.seconds }), { newTokens: 0, usd: 0, seconds: 0 })
  const meta = { screen, scenario, n, steps: sums.map(({ final, ...rest }) => rest), total, submissionExists: existsSync(sub) }
  writeFileSync(join(out, 'meta.json'), JSON.stringify(meta, null, 2))
  writeFileSync(join(out, 'final.md'), sums.map((s, i) => `## Bước ${i + 1}\n\n${s.final}\n`).join('\n'))
  return meta
}

if (process.argv[1]?.endsWith('run.mjs')) {
  const [screen, scenario, n] = process.argv.slice(2)
  const oi = process.argv.indexOf('--out')
  const outRoot = oi > 0 ? process.argv[oi + 1] : join(HERE, 'results', 'raw')
  const meta = runOne(screen, scenario, Number(n ?? 1), outRoot)
  console.log(JSON.stringify(meta.total), 'plugins:', meta.steps.map((s) => s.plugins.join('+') || '-').join(' | '))
}
