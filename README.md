# Scrum Feed

App macOS (Electron) để học Scrum Guide 2020 bản tiếng Việt: feed thẻ vuốt dọc, quiz, tình huống ERP, ôn tập ngắt quãng (FSRS hoặc SM-2, chọn trong Cài đặt), bản đồ thành thạo, bài kiểm tra, lộ trình kiểu dự án (Bảng học, Backlog, Timeline, Tốc độ học) và panel PDF tự cuộn đúng dòng trong sách. Chạy offline, không tài khoản, không gọi mạng.

![Ảnh động giới thiệu: thẻ khái niệm, quiz, sách tự mở đúng dòng, tìm kiếm, bản đồ](docs/screenshots/demo.gif)

## Ảnh chụp màn hình

| | |
|---|---|
| ![Feed thẻ khái niệm](docs/screenshots/01-feed.png)<br>**Feed**: thẻ ngắn, vuốt dọc (j/k hoặc cuộn) | ![Quiz và sách mở đúng dòng](docs/screenshots/02-quiz-pdf-highlight.png)<br>**Quiz**: trả lời xong, sách mở đúng câu căn cứ và giữ highlight |
| ![Thẻ hiểu lầm](docs/screenshots/03-hieu-lam.png)<br>**Hiểu lầm → Sự thật** (các Scrum-but phổ biến) | ![Bản đồ thành thạo](docs/screenshots/04-ban-do.png)<br>**Bản đồ thành thạo** theo từng khái niệm |
| ![Bảng học](docs/screenshots/05-bang-hoc.png)<br>**Bảng học** kiểu Sprint cho chính việc học | ![Chuẩn bị họp](docs/screenshots/06-chuan-bi-hop.png)<br>**Chuẩn bị họp**: ý chính theo sách + vài thẻ liên quan |
| ![Team tôi](docs/screenshots/07-team-toi.png)<br>**Team tôi**: tự đánh giá team đang làm Scrum đến đâu | ![Tìm kiếm](docs/screenshots/08-tim-kiem.png)<br>**Tìm kiếm** (⌘K / Ctrl+K), không cần gõ dấu |
| ![Chế độ tối](docs/screenshots/09-feed-toi.png)<br>**Chế độ tối** | |

> Ảnh dùng dữ liệu tiến độ mẫu. Tạo lại bằng `npm run build && npm run readme:media`.

## Chạy và build

```bash
npm install
npm run dev            # chạy chế độ phát triển
npm run build          # build main, preload, renderer vào out/
npm test               # unit test (Vitest)
npm run validate:content   # kiểm tra kho nội dung và quote khớp PDF đúng trang
npm run e2e            # e2e Playwright trên app Electron thật (cần npm run build trước)
npm run dist           # build + đóng gói .dmg vào release/
```

Lần đầu `npm install` có thể cần chạy `node node_modules/electron/install.js` để tải runtime Electron.

## Tải bản cài

Vào mục **Releases** của repo: macOS (Apple Silicon `arm64` và Intel `x64`, file `.dmg`) và Windows (`.exe` cài đặt hoặc `.zip` chạy trực tiếp). Các bản build **chưa ký số**, nên hệ điều hành sẽ cảnh báo lần đầu (xem bên dưới).

## Mở bản .dmg lần đầu

Bản build không ký số và không notarize. Kéo Scrum Feed vào Applications, rồi bấm chuột phải vào app, chọn **Open**, và xác nhận một lần. Nếu macOS vẫn chặn, vào System Settings, Privacy and Security, bấm **Open Anyway**.

## Cấu trúc

- `src/main`: tiến trình chính (lưu `progress.json` ghi nguyên tử, thông báo, Tray, nhập/xuất tiến độ).
- `src/preload`: cầu nối an toàn (`contextIsolation: true`).
- `src/renderer/src`: giao diện React + Tailwind + shadcn/ui. `components/` là các màn, `pdf/` là panel PDF và `openSource({ page, quote })`, `lib/appearance.ts` là bộ màu và giao diện.
- `src/shared`: logic thuần có test: SM-2 (`srs.ts`), lập lịch feed (`scheduler.ts`), thành thạo (`mastery.ts`), kiểm tra (`exam.ts`), lộ trình (`plan.ts`), chuẩn hoá và định vị quote (`normalize.ts`).
- `src/content/*.json`: kho nội dung. `concepts.json` là taxonomy.
- `assets/scrum-guide.pdf`: sách nguồn (CC BY-SA 4.0).

### Mở bản Windows chưa ký
Windows SmartScreen có thể hiện "Windows protected your PC": bấm **More info**, rồi **Run anyway**.

## Các lệnh kiểm

```bash
npx tsc --noEmit                 # kiểm kiểu
npx vitest run                   # unit test
npm run validate:content         # kho nội dung + quote khớp PDF
npx playwright test --trace off  # e2e trên app Electron thật (build trước: npm run build)
node scripts/shots.mjs           # chụp các màn vào build/shots/ để xem bằng mắt
```

## Build .dmg và cài lại vào /Applications

```bash
npm run build
npx electron-builder --mac dmg                    # chỉ kiến trúc của máy đang dùng
npm run dist:mac                                  # Intel + Apple Silicon
npm run dist:win                                  # Windows (nên build trên Windows hoặc bằng GitHub Actions)
# thoát Scrum Feed trước, rồi cài bản vừa build (ví dụ máy Intel):
ditto "release/mac/Scrum Feed.app" "/Applications/Scrum Feed.app"
```

File cài nằm trong `release/`, tên dạng `Scrum Feed-<phiên bản>-<hệ>-<kiến trúc>.<đuôi>`. Gắn tag `vX.Y.Z` lên GitHub thì workflow `.github/workflows/release.yml` tự build Mac + Windows và đính vào Releases.

## Thư viện chính ngoài mặc định của Electron/React

`shadcn/ui` (components trong `src/renderer/src/components/ui/`), `tailwindcss` và `@tailwindcss/vite`, `radix-ui`, `lucide-react`, `motion`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `@fontsource-variable/inter`, `@fontsource-variable/source-serif-4`, và các gói kiểu `@types/*` (chỉ dùng lúc biên dịch).

## Giấy phép
Mã nguồn: **MIT** (`LICENSE`). Nội dung học và sách nguồn: **CC BY-SA 4.0**, bản dịch tiếng Việt của Hướng Dẫn Scrum 2020 (Ken Schwaber & Jeff Sutherland; dịch: Đoàn Nguyễn Minh Tuệ). Chi tiết ở `NOTICE.md`.

## Đóng góp
Xem [`CONTRIBUTING.md`](CONTRIBUTING.md). Cách góp thẻ nhanh nhất: viết Markdown theo [`docs/CARD-FORMAT.md`](docs/CARD-FORMAT.md), chuyển bằng `npm run import:md`, kiểm bằng `npm run validate:content`.

## Thêm thẻ

1. Thêm vào một file trong `src/content/` (hoặc file mới), đúng hình dạng trong `src/shared/schema.ts`; xem `scripts/CONTENT-BRIEF.md`.
2. Thẻ thuộc sách phải có `source: { page, quote }`: `page` là số trang PDF (bắt đầu từ 1), `quote` copy nguyên văn từ sách, nằm trong đúng trang đó. Thẻ "Ngoài sách" không có `source`.
3. Chạy `npm run validate:content` cho đến khi sạch.

## Giao diện

Cài đặt, Màu sắc và hiển thị: chọn bộ có sẵn hoặc tùy chỉnh từng phần (màu nhấn trong 12 màu, thanh trên, nền menu, nền nội dung, đường kẻ), chế độ sáng tối, mật độ, cỡ chữ, bo góc, chuyển động. Phím tắt: `j`/`k` chuyển thẻ, `1`–`4` chọn đáp án, `Space` đã nhớ, `S` lưu, `P` mở/đóng sách, `⌘B` thu gọn thanh bên.
