#!/usr/bin/env node
/**
 * PHA 4 - chạy và xem tận mắt. Không phải công cụ của pha 1 hay pha 2.
 *
 * Mở LẦN LƯỢT từng trạng thái của màn và in ra những gì QUAN SÁT ĐƯỢC: màn vẽ ra gì, thông báo
 * nào bật lên, có hỏi lại không, nút Lưu sáng hay tối. Không đọc code, không chấm điểm, không
 * biết đáp án.
 *
 * Chạy được trên hai bản:
 *
 *   node run/walkthrough.mjs                       # bản code đang có (code-before/)
 *   node run/walkthrough.mjs --impl design         # bản thiết kế (mã nhúng trong design/*.html)
 *   node run/walkthrough.mjs --impl ../my/screen.js
 *
 * Hai bản chạy cùng một kịch bản, nên hai bản ghi đặt cạnh nhau là một phép đối chiếu khi CHẠY.
 *
 * ĐỌC TRƯỚC KHI DÙNG: chạy bản `design` trong lúc đang làm Pha 1 là tự đưa đáp án cho mình.
 * Bảng đối chiếu phải lập xong trước. Pha 4 tồn tại để bắt thứ BẢNG ĐÃ BỎ SÓT - nếu bạn dùng nó
 * để khỏi phải lập bảng thì bạn vừa bỏ mất cả phương pháp lẫn bài học.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))

/* ------------------------------------------------------------- nạp bản cần chạy */

/** Bản thiết kế: mã hành vi nằm trong <script type="text/x-prototype"> của file HTML. */
function loadFromDesign() {
  const html = readFileSync(join(HERE, '..', 'design', 'expense-claim.html'), 'utf8')
  const m = html.match(/<script[^>]*text\/x-prototype[^>]*>([\s\S]*?)<\/script\s*>/i)
  if (!m) throw new Error('không thấy khối <script type="text/x-prototype"> trong file thiết kế')
  // eslint-disable-next-line no-new-func
  const make = new Function(`${m[1]}\n;return Screen;`)
  return make()
}

async function loadImpl(spec) {
  if (spec === 'design') return loadFromDesign()
  const path = spec === 'code-before' ? join(HERE, '..', 'code-before', 'expense-claim.js') : resolve(spec)
  const mod = await import(pathToFileURL(path).href)
  const Cls = mod.ExpenseClaimScreen ?? mod.default ?? mod.Screen
  if (typeof Cls !== 'function') {
    throw new Error(`${path} không xuất ra lớp màn (chờ ExpenseClaimScreen, Screen hoặc default)`)
  }
  return Cls
}

/* ------------------------------------------------------- dụng cụ quan sát */

const DEFAULT_PROPS = { theme: 'light', viewState: 'normal', canEdit: true, status: 'DRAFT' }

/** Dựng một màn và bắt lại mọi thông báo / câu hỏi lại mà nó bật ra. */
function open(Cls, props = {}) {
  const screen = new Cls({ ...DEFAULT_PROPS, ...props })
  const seen = []
  screen.toast = (t) => seen.push(`thông báo: ${t}`)
  screen.confirm = (t) => seen.push(`HỎI LẠI: ${t}`)
  return { screen, seen }
}

const line = (row) => ({ id: 1, expenseCode: 'TAXI', claimedAmount: 10, approvedAmount: 10, reason: '', ...row })

/** Gọi một phương thức nếu bản dựng có; không có thì nói thẳng là không có. */
function call(screen, name, ...args) {
  if (typeof screen[name] !== 'function') return `(bản dựng KHÔNG có ${name}())`
  try {
    const out = screen[name](...args)
    return out === undefined ? null : out
  } catch (err) {
    return `NGOẠI LỆ trong ${name}(): ${err.message}`
  }
}

const show = (v) => (v === '' ? '(chuỗi rỗng)' : v === null ? null : String(v))

/* ------------------------------------------------------------- kịch bản */

const SCENARIOS = [
  {
    id: '1',
    title: '1. Màn đang tải',
    run(Cls) {
      const { screen } = open(Cls, { viewState: 'loading' })
      return [`màn vẽ ra: ${show(call(screen, 'render'))}`]
    },
  },
  {
    id: '2',
    title: '2. Màn rỗng - chưa có khoản chi nào',
    run(Cls) {
      const { screen } = open(Cls)
      return [`màn vẽ ra: ${show(call(screen, 'render'))}`]
    },
  },
  {
    id: '3',
    title: '3. Người dùng KHÔNG có quyền sửa (canEdit = false)',
    run(Cls) {
      const { screen } = open(Cls, { canEdit: false })
      screen.state.lines = [line({})]
      const before = screen.state.lines.length
      call(screen, 'onAddRow')
      return [
        `màn vẽ ra: ${show(call(screen, 'render'))}`,
        `bấm "Thêm dòng": số dòng ${before} -> ${screen.state.lines.length}`,
        `isReadOnly(): ${show(call(screen, 'isReadOnly'))}`,
      ]
    },
  },
  {
    id: '4',
    title: '4. Khoản chi bị CẮT so với số đề nghị',
    run(Cls) {
      const { screen } = open(Cls)
      const l = line({ approvedAmount: 4 })
      screen.state.lines = [l]
      return [
        `tình trạng dòng: ${show(call(screen, 'kindOf', l))}`,
        `số dòng thiếu lý do: ${(call(screen, 'validate') ?? []).length}`,
      ]
    },
  },
  {
    id: '5',
    title: '5. Khoản bị LOẠI, rồi thử sửa số duyệt',
    run(Cls) {
      const { screen, seen } = open(Cls)
      const l = line({ rejected: true })
      screen.state.lines = [l]
      const kind = call(screen, 'kindOf', l)
      call(screen, 'onAmountChange', 1, 7)
      return [
        `tình trạng dòng: ${show(kind)}`,
        `sau khi gõ số duyệt = 7: số duyệt còn là ${l.approvedAmount}`,
        ...(seen.length ? seen : ['(không có thông báo nào)']),
      ]
    },
  },
  {
    id: '6',
    title: '6. Bấm "Gửi duyệt" khi còn dòng thiếu lý do',
    run(Cls) {
      const { screen, seen } = open(Cls)
      screen.state.lines = [line({ approvedAmount: 4 }), line({ id: 2, approvedAmount: 99 })]
      call(screen, 'onSubmit')
      return seen.length ? seen : ['(không có thông báo nào)']
    },
  },
  {
    // Kịch bản này phải có MỘT khoản BỊ LOẠI và không có dòng nào khác.
    // Dựng bằng dòng Thiếu / Thừa thì cả hai bản đều chặn gửi vì những dòng ấy, và hậu quả nặng
    // nhất của bẫy "bảng nhánh thiếu khoá" - phiếu HỎNG đi qua mà không ai ghi lý do - không lộ
    // ra. Một kịch bản không phân biệt được hai bản là một kịch bản không kiểm gì.
    id: '6b',
    title: '6b. Gửi duyệt khi dòng duy nhất là khoản BỊ LOẠI, chưa ghi lý do',
    run(Cls) {
      const { screen, seen } = open(Cls)
      const l = line({ rejected: true, reason: '' })
      screen.state.lines = [l]
      const missing = (call(screen, 'validate') ?? []).length
      call(screen, 'onSubmit')
      return [
        `tình trạng dòng: ${show(call(screen, 'kindOf', l))}`,
        `số dòng bị đòi lý do: ${missing}`,
        ...(seen.length ? seen : ['(không có thông báo nào - phiếu đi thẳng)']),
      ]
    },
  },
  {
    id: '7',
    title: '7. Bấm "Bỏ thay đổi" khi đang có thay đổi chưa lưu',
    run(Cls) {
      const { screen, seen } = open(Cls)
      screen.state.lines = [line({})]
      call(screen, 'onAmountChange', 1, 8)
      const before = `${screen.state.lines.length} dòng, dirty = ${screen.state.dirty}`
      call(screen, 'onCancelAll')
      return [
        `trước khi bấm: ${before}`,
        `sau khi bấm:   ${screen.state.lines.length} dòng, dirty = ${screen.state.dirty}`,
        ...(seen.length ? seen : ['(KHÔNG hỏi lại gì)']),
      ]
    },
  },
  {
    id: '8',
    title: '8. Gõ số âm vào một dòng, rồi XOÁ chính dòng đó',
    run(Cls) {
      const { screen } = open(Cls)
      screen.state.lines = [line({}), line({ id: 2 })]
      call(screen, 'onToggleNote', 2)
      call(screen, 'onAmountChange', 2, -5)
      const mid = [
        `sau khi gõ -5 vào dòng 2: lỗi đang treo = ${JSON.stringify(screen.state.errors)}`,
        `  ô ghi chú đang mở ở dòng: ${screen.state.expandedRowId}`,
        `  thanh chân màn: ${show(call(screen, 'footer'))}`,
      ]
      call(screen, 'onRemoveRow', 2)
      return [
        ...mid,
        `sau khi XOÁ dòng 2:        lỗi đang treo = ${JSON.stringify(screen.state.errors)}`,
        `  ô ghi chú đang mở ở dòng: ${screen.state.expandedRowId}`,
        `  còn lại ${screen.state.lines.length} dòng trên màn`,
        `  thanh chân màn: ${show(call(screen, 'footer'))}`,
        `  nút Lưu sáng không: ${show(call(screen, 'canSave'))}`,
      ]
    },
  },
  {
    id: '9',
    title: '9. Bảng kê ĐÃ THANH TOÁN - không được sửa nữa',
    run(Cls) {
      const { screen } = open(Cls, { status: 'PAID' })
      screen.state.lines = [line({})]
      const before = screen.state.lines[0].approvedAmount
      call(screen, 'onAmountChange', 1, 3)
      call(screen, 'onRemoveRow', 1)
      return [
        `isReadOnly(): ${show(call(screen, 'isReadOnly'))}`,
        `gõ số duyệt: ${before} -> ${screen.state.lines[0]?.approvedAmount ?? '(dòng đã biến mất)'}`,
        `bấm xoá dòng: còn ${screen.state.lines.length} dòng`,
      ]
    },
  },
]

/* ---------------------------------------------------------------- chạy */

function parse(argv) {
  const args = { impl: 'code-before', only: null }
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--impl') args.impl = argv[++i]
    else if (argv[i] === '--only') args.only = String(argv[++i] ?? '').trim()
    else if (argv[i] === '--help' || argv[i] === '-h') args.help = true
  }
  return args
}

const HELP = `walkthrough.mjs - mở từng trạng thái của màn và in ra thứ quan sát được (Pha 4)

  node run/walkthrough.mjs [--impl code-before | design | <đường-dẫn.js>] [--only N]

  --impl design   chạy bản thiết kế. CHỈ dùng ở Pha 4, sau khi bảng đối chiếu đã xong.
  --only N        chỉ chạy kịch bản mang mã N (1…9, kể cả 6b)`

async function main() {
  const args = parse(process.argv.slice(2))
  if (args.help) {
    console.log(HELP)
    return
  }
  let Cls
  try {
    Cls = await loadImpl(args.impl)
  } catch (err) {
    console.error(`Không nạp được bản "${args.impl}": ${err.message}`)
    process.exit(2)
  }

  if (args.only && !SCENARIOS.some((s) => s.id === args.only)) {
    console.error(
      `Không có kịch bản "${args.only}". Các mã đang có: ` + SCENARIOS.map((s) => s.id).join(', ')
    )
    process.exit(2)
  }

  console.log(`Chạy màn "Bảng kê chi phí công tác" - bản: ${args.impl}`)
  console.log('='.repeat(72))
  for (const s of SCENARIOS) {
    if (args.only && args.only !== s.id) continue
    console.log(`\n${s.title}`)
    let out
    try {
      out = s.run(Cls)
    } catch (err) {
      out = [`NGOẠI LỆ: ${err.message}`]
    }
    for (const row of out) console.log(`   ${row}`)
  }
  console.log(
    '\n' +
      '='.repeat(72) +
      '\nĐối chiếu từng dòng trên với cột "Hành vi đúng phải là gì" trong bảng của bạn.' +
      '\nDòng nào bảng không nói gì tới -> bảng đã hở, thêm dòng mới và ghi rõ.'
  )
}

main()
