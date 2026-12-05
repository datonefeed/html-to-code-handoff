// ===== FILE: src/screens/don-hang.js =====
import { h } from '../lib/h.js'

const VAT = { BOOK: 0, DEFAULT: 0.08 }
const FREE_SHIP_FROM = 500000
const SHIP_FEE = 30000
const REMOTE = ['Hà Giang', 'Lai Châu', 'Điện Biên', 'Cao Bằng']
const VIP_RATE = 0.05

export function createScreen(props, env) {
  const state = {
    customerId: props.customers[0].id,
    mode: 'ship',
    address: props.customers[0].defaultAddress,
    province: props.customers[0].province,
    lines: [],
    coupon: null,
    couponMsg: '',
  }
  const item = (id) => props.catalog.find((c) => c.id === id)
  const customer = () => props.customers.find((c) => c.id === state.customerId)
  const subtotal = () => state.lines.reduce((s, l) => s + item(l.id).price * l.qty, 0)

  function totals() {
    const goods = subtotal()
    const vip = customer().tier === 'VIP' ? goods * VIP_RATE : 0
    const couponOff = state.coupon ? state.coupon.amount : 0
    const goodsAfter = Math.max(0, goods - vip - couponOff)
    let tax = 0
    for (const l of state.lines) {
      const it = item(l.id)
      tax += goodsAfter * ((it.price * l.qty) / (goods || 1)) * (it.category === 'BOOK' ? VAT.BOOK : VAT.DEFAULT)
    }
    const ship = state.mode === 'pickup' ? 0 : goods >= FREE_SHIP_FROM && !REMOTE.includes(state.province) ? 0 : SHIP_FEE
    return { goods, vip, couponOff, tax, ship, total: goodsAfter + tax + ship }
  }

  const actions = {
    customer(id) { state.customerId = id },
    applyCoupon(raw) {
      const code = String(raw ?? '').trim().toUpperCase()
      const c = props.coupons.find((x) => x.code.toUpperCase() === code)
      if (!c) { state.coupon = null; state.couponMsg = 'Mã không tồn tại'; return }
      if (c.expires < env.now().toISOString().slice(0, 10)) { state.coupon = null; state.couponMsg = 'Mã đã hết hạn'; return }
      state.coupon = c
      state.couponMsg = 'Đã áp mã ' + c.code
    },
  }

  function view() {
    const t = totals()
    return h('section', {}, [
      h('p', {}, ['Tổng cộng: ', h('strong', {}, [t.total.toLocaleString('vi-VN') + ' đ'])]),
      h('p', {}, [state.couponMsg]),
    ])
  }

  return { state, actions, view }
}
