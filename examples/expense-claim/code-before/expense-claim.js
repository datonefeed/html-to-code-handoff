/**
 * BẢN CODE ĐÃ CHUYỂN - dùng làm bài tập.
 *
 * Bản này "sạch" theo mọi nghĩa máy đo được: không lỗi cú pháp (`node --check` xanh), không biến
 * thừa, chạy được, nhìn giống bản thiết kế. Nhưng nó THIẾU hành vi so với
 * `../design/expense-claim.html`.
 *
 * Nhiệm vụ: tìm chỗ thiếu bằng bảng đối chiếu, đừng tìm bằng cách đọc lướt. Đáp án ở
 * `../SOLUTION.md` - chỉ mở sau khi đã tự lập bảng.
 */

const rowKindConfig = {
  FULL: { label: 'Duyệt đủ', needsReason: false, editableAmount: true, tone: 'neutral' },
  CUT: { label: 'Cắt bớt', needsReason: true, editableAmount: true, tone: 'warn' },
  OVER: { label: 'Duyệt vượt', needsReason: true, editableAmount: true, tone: 'warn' },
}

const statusConfig = {
  DRAFT: { label: 'Nháp', canSubmit: true, canEditLines: true },
  SUBMITTED: { label: 'Chờ duyệt', canSubmit: false, canEditLines: false },
  PAID: { label: 'Đã thanh toán', canSubmit: false, canEditLines: false },
}

const DEFAULT_KIND = { label: '-', needsReason: false, editableAmount: true, tone: 'neutral' }

export class ExpenseClaimScreen {
  constructor(props = {}) {
    this.props = { status: 'DRAFT', viewState: 'normal', ...props }
    this.state = {
      lines: [],
      dirty: false,
      errors: {},
      expandedRowId: null,
      loading: this.props.viewState === 'loading',
    }
  }

  canEdit() {
    return true
  }

  isReadOnly() {
    return !statusConfig[this.props.status].canEditLines
  }

  kindOf(line) {
    if (line.rejected) return 'REJECTED'
    if (line.approvedAmount < line.claimedAmount) return 'CUT'
    if (line.approvedAmount > line.claimedAmount) return 'OVER'
    return 'FULL'
  }

  configOf(line) {
    return rowKindConfig[this.kindOf(line)] || DEFAULT_KIND
  }

  onAmountChange(lineId, value) {
    if (this.isReadOnly()) return
    const amount = Number(value)
    const line = this.state.lines.find((l) => l.id === lineId)
    if (!line) return
    if (amount < 0) {
      this.state.errors[lineId] = 'Số duyệt không được âm'
    } else {
      delete this.state.errors[lineId]
    }
    line.approvedAmount = amount
    this.markDirty()
  }

  onToggleRejected(lineId) {
    if (this.isReadOnly()) return
    const line = this.state.lines.find((l) => l.id === lineId)
    if (!line) return
    line.rejected = !line.rejected
    this.markDirty()
  }

  onAddRow() {
    if (this.isReadOnly()) return
    this.state.lines.push({ id: Date.now(), expenseCode: '', claimedAmount: 0, approvedAmount: 0, reason: '' })
    this.markDirty()
  }

  onRemoveRow(lineId) {
    if (this.isReadOnly()) return
    this.state.lines = this.state.lines.filter((l) => l.id !== lineId)
    this.markDirty()
  }

  onToggleNote(lineId) {
    this.state.expandedRowId = this.state.expandedRowId === lineId ? null : lineId
  }

  validate() {
    return this.state.lines.filter((line) => {
      const cfg = this.configOf(line)
      return cfg.needsReason && !String(line.reason || '').trim()
    })
  }

  onSubmit() {
    if (!statusConfig[this.props.status].canSubmit) return
    const missing = this.validate()
    if (missing.length > 0) {
      this.toast('Còn ' + missing.length + ' dòng chưa ghi lý do.')
      return
    }
    this.confirm('Gửi bảng kê đi duyệt?')
  }

  onCancelAll() {
    this.state.lines = []
    this.state.dirty = false
    this.state.errors = {}
  }

  markDirty() {
    if (this.isReadOnly()) return
    this.state.dirty = true
  }

  canSave() {
    return this.state.dirty && Object.keys(this.state.errors).length === 0
  }

  footer() {
    if (!this.state.dirty) return ''
    const blocked = Object.keys(this.state.errors).length
    if (blocked > 0) {
      return '<footer>Còn ' + blocked + ' ô đang lỗi<button disabled>Lưu</button></footer>'
    }
    return '<footer>Có thay đổi chưa lưu<button>Lưu</button></footer>'
  }

  toast(text) {
    console.log('[toast]', text)
  }

  confirm(text) {
    console.log('[confirm]', text)
  }

  render() {
    if (this.state.loading) return '<div class="skeleton">Đang tải…</div>'
    if (this.state.lines.length === 0) return '<p class="empty-state">Chưa có khoản chi nào.</p>'
    return '<table></table>'
  }
}
