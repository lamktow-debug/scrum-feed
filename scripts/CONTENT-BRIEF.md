# Brief soạn nội dung Scrum Feed (dùng chung cho mọi agent soạn thẻ)

Bối cảnh: app học Scrum Guide 2020 bản tiếng Việt cho người mới học Scrum không chuyên IT (BA, PO, quản lý), thường làm việc với team phát triển phần mềm nội bộ. Giọng: ngắn, thân mật, rõ, không giáo điều, KHÔNG emoji. Thuật ngữ giữ tiếng Anh như bản dịch (Scrum Team, Developers, Product Owner, Scrum Master, Sprint, Sprint Planning, Daily Scrum, Sprint Review, Sprint Retrospective, Product Backlog, Sprint Backlog, Increment, Product Goal, Sprint Goal). "Định Nghĩa về Sự Hoàn Tất" kèm (DoD) ở lần đầu trong thẻ.

## Nguồn sự thật
- Text PDF theo trang: `build/pdf-pages.json` (mảng {page, text, lines}); `page` là số trang PDF 1-based (page 1 là bìa; nội dung từ 2 đến 15). ĐỌC KỸ trước khi viết.
- Khái niệm cho phép (conceptId): `src/content/concepts.json`. Khái niệm có `outside:true` chỉ dùng cho thẻ loại outside; thẻ thuộc sách KHÔNG dùng chúng.
- Hình dạng thẻ: `src/shared/schema.ts` (zod, strict: không thêm field lạ) và `src/shared/types.ts`.

## Quy tắc cứng
1. Mọi thẻ thuộc sách có `source: { page, quote }`. `quote` là chuỗi COPY NGUYÊN VĂN từ text PDF, ≤ 220 ký tự, nằm trọn trong MỘT trang, không diễn giải, không chứa ký tự "●". Quote được so khớp sau chuẩn hoá (gộp khoảng trắng/xuống dòng, không phân biệt hoa thường, gạch nối đặc biệt về "-"), nên quote có thể kéo qua nhiều dòng. Chọn quote đủ cụ thể để chứng minh nội dung thẻ.
2. Bản dịch có lỗi chính tả (ví dụ "thích thích ứng", "được tư do", "được yêu cần"): đừng đưa các câu đó vào quote; chọn câu khác.
3. Không bịa. Không khẳng định điều sách không nói như thể sách nói. Điều ngoài sách chỉ nằm ở loại `outside` (nhãn "Ngoài sách", KHÔNG có `source`).
4. Mỗi thẻ có `conceptId` (thuộc taxonomy) và `difficulty` 1–3 (1 dễ, 3 khó).
5. Id ổn định, dạng `<tiền tố>-<conceptId>-<NNN>` (NNN 3 chữ số), tiền tố: c=concept, d=didyouknow, m=myth, q=quiz, s=scenario, o=outside. Id phải duy nhất toàn kho.
6. Số liệu sách có thật (đừng nhầm): Sprint ≤ 1 tháng; Sprint Planning tối đa 8 tiếng/Sprint 1 tháng; Daily Scrum 15 phút; Sprint Review tối đa 4 tiếng; Sprint Retrospective tối đa 3 tiếng; Scrum Team thường 10 người hoặc ít hơn; 5 giá trị; 3 trụ cột; 3 tạo phẩm với 3 ràng buộc; 4 sự kiện chính thức chứa trong Sprint (Sprint là sự kiện thứ 5); Developers chia hạng mục thành phần nhỏ hoàn thành trong một ngày hoặc nhanh hơn.

## Kiểm tra
Chạy `node scripts/validate-content.ts --file <tên file của bạn>.json` cho đến khi sạch (nó kiểm tra schema, id, conceptId, quote khớp PDF đúng trang, số đáp án...). CHỈ ghi vào file được giao. KHÔNG commit, KHÔNG cài gói, KHÔNG sửa file khác. Nếu file quá dài để ghi một lần, chia thành nhiều file `<tên>-1.json`, `<tên>-2.json` (cùng thư mục src/content/). Dùng Write tool; hoặc Python/Node một script tạm trong thư mục scratchpad để sinh JSON UTF-8 (ensure_ascii=False). Báo lại tối đa 5 dòng: số thẻ, kết quả validate, lưu ý.

## Hình dạng từng loại (ví dụ)
concept/didyouknow: {"id":"c-sprint-001","type":"concept","conceptId":"sprint","difficulty":1,"title":"...","body":"≤ 60 từ","source":{"page":8,"quote":"..."},"hook":"Vậy ai mới có quyền huỷ một Sprint?","nextId":"c-cancel-sprint-001"}  (hook+nextId đi cùng nhau, tuỳ chọn; thẻ nextId trỏ tới phải là concept/didyouknow và là thẻ giải đáp ngay câu hook)
myth: {"id":"m-...","type":"myth","conceptId":"...","difficulty":2,"myth":"Hiểu lầm: ...","truth":"Sự thật theo sách: ...","source":{...}}
quiz: {"id":"q-...","type":"quiz","conceptId":"...","difficulty":2,"question":"...","options":[{"text":"...","correct":true},{"text":"...","correct":false,"why":"vì sao sai"},{...3 sai, mỗi cái có why}],"explanation":"vì sao đáp án đúng, nêu sách nói gì","source":{...}}  (đúng 4 đáp án, đúng 1 correct; vị trí đáp án đúng rải đều, đừng luôn đặt đầu; đáp án sai phải hợp lý, không lộ liễu)
scenario: {"id":"s-...","type":"scenario","conceptId":"...","difficulty":2,"title":"...","situation":"bối cảnh ERP nội bộ ...","options":[{"text":"...","feedback":"phản hồi riêng","best":true},{"text":"...","feedback":"...","best":false},...],"bookSays":"Sách nói gì (căn cứ cho đáp án tốt nhất)","source":{...}}  (3–4 lựa chọn, đúng 1 best)
outside: {"id":"o-...","type":"outside","conceptId":"<khái niệm outside>","difficulty":1,"title":"...","body":"giải thích bằng lời dân không chuyên","example":"ví dụ gắn ERP nội bộ"}  (KHÔNG có source)
