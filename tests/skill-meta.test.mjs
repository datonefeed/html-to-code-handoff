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
  suiteVersion: '10',
  suiteSha: 'f47a503be5e3ba41',
  sharedSha: {
    'tests/lib/skill-suite.mjs': 'f47a503be5e3ba41',
    'tests/lib/feature-usage.mjs': '688af047aafbed8e',
    'tests/trio-hint.test.mjs': 'c3ec49dd8ef581e6',
    'docs/interop.md': '94b0743fd8ffecc3',
    'docs/roadmap.md': 'ad855d6e264b8ad9',
    'scripts/trio-hint.mjs': '95b7cbd14e725899',
    'scripts/read-doc.mjs': '6b3e4513be9683f9',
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
  scripts: ['read-doc.mjs', 'scan-design.mjs', 'check-parity.mjs'],
  // trio-hint.mjs in RỖNG với --exit-zero (đó là cách nó im khi người dùng tắt gợi ý),
  // nên phép kiểm "mọi script in gì đó" không áp được. Nó có bài kiểm riêng:
  // tests/trio-hint.test.mjs.
  scriptsNotChecked: {
    'trio-hint.mjs':
      'in RỖNG với --exit-zero (đó là cách nó im khi người dùng tắt gợi ý) nên phép kiểm ' +
      '"mọi script in gì đó" không áp được; có bài kiểm riêng tests/trio-hint.test.mjs - 2026-12-03',
  },
})
