/**
 * Phần "đóng gói" của plugin: manifest, frontmatter từng skill, lệnh chèn, agent soát, hook,
 * bản portable, liên kết trong tài liệu.
 *
 * Luật nằm ở tests/lib/skill-suite.mjs (giống hệt nhau ở cả ba repo của bộ). File này chỉ khai
 * những thứ RIÊNG của repo - trước đây ba repo có ba bản chép tay khác nhau đúng hai dòng.
 */
import { fileURLToPath } from 'node:url'
import { registerSkillMetaTests } from './lib/skill-suite.mjs'

registerSkillMetaTests({
  root: fileURLToPath(new URL('..', import.meta.url)),
  // Bump SUITE_VERSION trong skill-suite.mjs rồi khai lại sha ở đây - xem AGENTS.md.
  suiteVersion: '6',
  suiteSha: '3b6bd7ca94a3770e',
  sharedSha: {
    'tests/lib/skill-suite.mjs': '3b6bd7ca94a3770e',
    'tests/lib/feature-usage.mjs': '688af047aafbed8e',
    'tests/trio-hint.test.mjs': 'c3ec49dd8ef581e6',
    'docs/interop.md': '54fafd6eba04f31e',
    'docs/roadmap.md': '4b2dce20610c5247',
    'scripts/trio-hint.mjs': '95b7cbd14e725899',
  },
  pluginName: 'html-to-code-handoff',
  marketplace: 'handoff-marketplace',
  skills: ['method', 'scan', 'convert', 'review'],
  writesFiles: ['scan', 'convert'],
  agents: ['parity-auditor'],
  readOnlyAgents: ['parity-auditor'],
  sharedVocabulary: [['scripts/scan-design.mjs', ['DONE', 'MISSING', 'DIFF', 'BLOCKED', 'TODO']], ['skills/method/SKILL.md', ['DONE', 'MISSING', 'DIFF', 'BLOCKED', 'TODO']]],
  hookFixtures: [
    { name: 'thư mục trống - hook phải IM', files: { 'README.md': '# trống\n' }, mustBeQuiet: true },
    {
      name: 'có bảng còn dòng chưa xong - hook phải NÓI',
      files: { 'parity-man.md': "# Bảng đối chiếu\\\n\\\n| # | Mục | Hành vi đúng phải là gì | Trạng thái |\\\n|---|-----|-------------------------|------------|\\\n| M1 | nút Lưu |  | TODO |\\\n| M2 | nút Huỷ | hỏi lại khi đang có thay đổi | MISSING |" },
      mustSpeak: true,
    },
    { name: 'bảng RỖNG', files: { 'parity-man.md': '' } },
    { name: 'bảng không phải markdown', files: { 'parity-man.md': '\u0000\u0001 rác nhị phân \uFFFD' } },
    {
      name: 'bảng có cột Trạng thái nhưng dòng vỡ',
      files: { 'parity-man.md': '| Trạng thái |\n| --- |\n| |\n|||\n' },
    },
  ],
  scripts: ['scan-design.mjs', 'check-parity.mjs'],
  // trio-hint.mjs in RỖNG với --exit-zero (đó là cách nó im khi người dùng tắt gợi ý),
  // nên phép kiểm "mọi script in gì đó" không áp được. Nó có bài kiểm riêng:
  // tests/trio-hint.test.mjs.
  scriptsNotChecked: ['trio-hint.mjs'],
})
