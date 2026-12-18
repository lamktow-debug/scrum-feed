# Định dạng thẻ

Thẻ nằm trong `src/content/*.json` (mỗi file là một mảng thẻ), kiểm bằng schema `src/shared/schema.ts`. Bạn có thể viết JSON trực tiếp, hoặc viết Markdown rồi chuyển bằng `npm run import:md`.

## Markdown
Các khối cách nhau bằng dòng `---`. Mỗi dòng dạng `Khoá: giá trị` (dòng thụt vào ở dưới sẽ nối vào giá trị trước). Dòng bắt đầu bằng `#` hoặc `<!--` là chú thích.

| Loại | Khoá |
|---|---|
| mọi thẻ | `Loại`, `Khái niệm` (id trong `src/content/concepts.json`), `Độ khó` (1 đến 3), `Id` (tuỳ chọn, tự sinh dạng `c-<khái niệm>-9NN`) |
| `concept`, `didyouknow` | `Tiêu đề`, `Nội dung` (≤ 60 từ), `Trang`, `Trích`; tuỳ chọn `Gợi mở` + `Tiếp theo` (id thẻ giải đáp) |
| `myth` | `Hiểu lầm`, `Sự thật`, `Trang`, `Trích` |
| `quiz` | `Câu hỏi`, `Giải thích`, `Trang`, `Trích`; 4 dòng đáp án: `+ đúng` và `- sai :: lý do sai` |
| `scenario` | `Tiêu đề`, `Tình huống`, `Sách nói`, `Trang`, `Trích`; 3 đến 4 lựa chọn: `+ lựa chọn tốt nhất :: phản hồi`, `- lựa chọn khác :: phản hồi` |
| `outside` | `Tiêu đề`, `Nội dung`, `Ví dụ` (không có `Trang`/`Trích`) |

Mẫu đầy đủ: [`templates/cards.example.md`](templates/cards.example.md).

## Quy tắc nguồn
`Trang` là số trang **PDF** (bắt đầu từ 1; trang in = trang PDF trừ 1). `Trích` là câu **copy nguyên văn** từ `assets/scrum-guide.pdf`, nằm trong một trang, tối đa 220 ký tự. `npm run validate:content` kiểm từng quote có thật trong đúng trang.

## Chuyển và kiểm
```bash
npm run extract:pdf        # một lần
npm run import:md -- cards.md src/content/community-ten-ban.json
npm run validate:content
```
Nếu gặp lỗi `thẻ ... quote KHÔNG khớp`, mở PDF, copy lại câu cho đúng. Bản dịch có vài lỗi chính tả, hãy chọn câu khác thay vì sao chép lỗi.
