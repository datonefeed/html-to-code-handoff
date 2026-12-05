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
  suiteVersion: '20',
  suiteSha: '0be5703d1f26b609',
  sharedSha: {
    'tests/lib/skill-suite.mjs': '0be5703d1f26b609',
    'tests/lib/feature-usage.mjs': '1c2c588c534ca85f',
    'tests/trio-hint.test.mjs': 'c3ec49dd8ef581e6',
    'docs/interop.md': '417fddabc9cba9f9',
    'docs/roadmap.md': 'e86225d4bb6ae7da',
    'scripts/trio-hint.mjs': '73c68845d0293c84',
    'scripts/read-doc.mjs': '6b3e4513be9683f9',
    'docs/decisions/0001-dong-bo-file-dung-chung.md': 'b73ab123631b6605',
  },
  pluginName: 'html-to-code-handoff',
  marketplace: 'handoff-marketplace',
  skills: ['method', 'scan', 'convert', 'review'],
  writesFiles: ['scan', 'convert'],
  agents: ['parity-auditor'],
  readOnlyAgents: ['parity-auditor'],
  sharedVocabulary: [['scripts/scan-design.mjs', ['DONE', 'MISSING', 'DIFF', 'BLOCKED', 'TODO']], ['skills/method/SKILL.md', ['DONE', 'MISSING', 'DIFF', 'BLOCKED', 'TODO']], ['skills/review/SKILL.md', ['đã có thì KHÔNG chép đè mẫu lên']], ['skills/scan/SKILL.md', ['Điền và sửa bảng đối chiếu bằng công cụ Edit', 'Không tự viết script sửa hàng loạt']], ['skills/review/SKILL.md', ['Điền và sửa bảng đối chiếu bằng công cụ Edit', 'Không tự viết script sửa hàng loạt']], ['skills/convert/SKILL.md', ['Điền và sửa bảng đối chiếu bằng công cụ Edit', 'Không tự viết script sửa hàng loạt']], ['skills/method/SKILL.md', ['canvas.json', '*.dc.html', 'không nhắc gì', 'Là thiết kế → chưa viết code', '/html-to-code-handoff:scan <link>']], ['skills/scan/SKILL.md', ['đường THỬ NGHIỆM', 'KHÔNG lưu được ra đĩa thì dừng', 'bạn phải nói lại câu đó với người dùng', 'giữ nguyên nó']]],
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
  scripts: ['read-doc.mjs', 'scan-design.mjs', 'check-parity.mjs', 'design-source.mjs'],
  // trio-hint.mjs in RỖNG với --exit-zero (đó là cách nó im khi người dùng tắt gợi ý),
  // nên phép kiểm "mọi script in gì đó" không áp được. Nó có bài kiểm riêng:
  // tests/trio-hint.test.mjs.
  scriptsNotChecked: {
    'trio-hint.mjs':
      'in RỖNG với --exit-zero (đó là cách nó im khi người dùng tắt gợi ý) nên phép kiểm ' +
      '"mọi script in gì đó" không áp được; có bài kiểm riêng tests/trio-hint.test.mjs - 2026-12-03',
  },
})
