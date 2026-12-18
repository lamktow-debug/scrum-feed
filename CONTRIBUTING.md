# Đóng góp cho Scrum Feed

Cảm ơn bạn quan tâm. Đóng góp **nội dung** (thẻ đúng, rõ, có căn cứ) có giá trị hơn đóng góp mã với dự án này.

## Cách góp thẻ nhanh nhất
1. Đọc hình dạng các loại thẻ trong [`docs/CARD-FORMAT.md`](docs/CARD-FORMAT.md).
2. Viết thẻ bằng Markdown theo mẫu ở [`docs/templates/cards.example.md`](docs/templates/cards.example.md), rồi chuyển sang JSON:
   ```bash
   npm run import:md -- docs/templates/cards.example.md src/content/community-ten-ban.json
   ```
   (hoặc viết thẳng JSON vào một file mới trong `src/content/`).
3. Kiểm tra: `npm run extract:pdf` (một lần) rồi `npm run validate:content`.
4. Mở Pull Request.

## Quy tắc nội dung
- Thẻ thuộc sách phải có `source { page, quote }`: `quote` copy **nguyên văn** từ `assets/scrum-guide.pdf`, nằm trong một trang, tối đa 220 ký tự. `validate:content` tự kiểm.
- Điều ngoài sách phải ở loại `outside` (không có `source`, có nhãn "Ngoài sách").
- Không bịa, không khẳng định điều sách không nói như thể sách nói.
- Văn phong ngắn, thân mật, không emoji, không game hoá.
- Bằng việc đóng góp, bạn đồng ý nội dung theo CC BY-SA 4.0 và mã theo MIT (xem `NOTICE.md`).

## Phạm vi dự án (không nhận)
Tài khoản, đồng bộ đám mây, XP/huy hiệu/streak, quảng cáo, thu thập dữ liệu. App chạy offline và giữ dữ liệu trên máy người dùng.

## Chạy dự án
```bash
npm install
npm run extract:pdf     # trích text PDF (cần cho validate và test)
npm run dev
npx tsc --noEmit && npx vitest run && npm run validate:content
```
Phát triển cần Node 24 (script chạy TypeScript trực tiếp).
