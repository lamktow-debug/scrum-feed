// Chế độ "chuẩn bị cuộc họp": gom vài thẻ liên quan + các ý chính từ sách. Hàm thuần.
import type { Card, SrsState } from './types.ts'
import { interleave, type Rng } from './scheduler.ts'

export interface Meeting {
  id: string
  name: string
  /** mô tả ngắn: họp này để làm gì */
  blurb: string
  conceptIds: string[]
  /** ý chính theo sách (đã đối chiếu Scrum Guide 2020 bản tiếng Việt) */
  facts: string[]
}

export const MEETINGS: Meeting[] = [
  {
    id: 'planning',
    name: 'Sprint Planning',
    blurb: 'Họp lập kế hoạch đầu Sprint với team.',
    conceptIds: ['sprint-planning', 'sprint-goal', 'sprint-backlog', 'product-backlog'],
    facts: [
      'Giới hạn tối đa tám tiếng cho Sprint một tháng; Sprint ngắn hơn thì thường ngắn hơn.',
      'Ba chủ đề: Why (Sprint Goal), What (chọn hạng mục từ Product Backlog), How (kế hoạch thực hiện).',
      'Product Owner đề xuất cách tăng giá trị; Developers chọn hạng mục và tự lập kế hoạch.',
      'Sprint Goal phải được thông qua trước khi kết thúc Sprint Planning.',
      'Không ai ngoài Developers bảo họ cách chuyển hạng mục thành phần Increment.'
    ]
  },
  {
    id: 'daily',
    name: 'Daily Scrum',
    blurb: 'Họp 15 phút mỗi ngày của Developers.',
    conceptIds: ['daily-scrum', 'sprint-goal', 'sprint-backlog'],
    facts: [
      'Sự kiện 15 phút dành cho Developers, cùng giờ và địa điểm mỗi ngày.',
      'Mục đích: kiểm tra tiến độ hướng tới Sprint Goal và điều chỉnh Sprint Backlog nếu cần.',
      'Developers tự chọn hình thức; bản 2020 bỏ ba câu hỏi bắt buộc.',
      'Product Owner hoặc Scrum Master chỉ tham dự với tư cách Developers nếu cũng làm hạng mục trong Sprint Backlog.'
    ]
  },
  {
    id: 'review',
    name: 'Sprint Review',
    blurb: 'Buổi cho các bên liên quan xem kết quả Sprint.',
    conceptIds: ['sprint-review', 'increment', 'product-goal', 'dod'],
    facts: [
      'Mục đích: kiểm tra kết quả Sprint và xác định thích ứng trong tương lai.',
      'Là một buổi làm việc, nên tránh hạn chế nó thành một buổi trình bày.',
      'Giới hạn tối đa bốn tiếng cho Sprint một tháng; là sự kiện kế cuối của Sprint.',
      'Hạng mục không thoả Định Nghĩa về Sự Hoàn Tất (DoD) không được trình bày ở đây.',
      'Product Backlog có thể được điều chỉnh để phù hợp những cơ hội mới.'
    ]
  },
  {
    id: 'retro',
    name: 'Sprint Retrospective',
    blurb: 'Buổi nhìn lại cách làm việc để cải tiến.',
    conceptIds: ['sprint-retro', 'inspection', 'adaptation', 'values'],
    facts: [
      'Mục đích: lập kế hoạch những cách tăng chất lượng và hiệu quả.',
      'Kiểm tra con người, tương tác, quy trình, công cụ và Định Nghĩa về Sự Hoàn Tất.',
      'Giới hạn tối đa ba tiếng cho Sprint một tháng; kết thúc Sprint.',
      'Cải tiến ảnh hưởng nhiều nhất được xử lý sớm, thậm chí đưa vào Sprint Backlog kế tiếp.'
    ]
  },
  {
    id: 'refine',
    name: 'Tinh chỉnh Product Backlog',
    blurb: 'Làm rõ và sắp xếp lại danh sách việc.',
    conceptIds: ['product-backlog', 'product-owner', 'product-goal'],
    facts: [
      'Tinh chỉnh là hoạt động liên tục: chia nhỏ và định nghĩa rõ thêm hạng mục (mô tả, thứ tự, độ lớn).',
      'Developers chịu trách nhiệm ước lượng độ lớn; Product Owner có thể giúp họ cân nhắc.',
      'Product Owner sắp thứ tự; Product Owner là một người, không phải một hội đồng.',
      'Nhu cầu thay đổi Product Backlog được đưa ra bằng cách thuyết phục Product Owner.'
    ]
  },
  {
    id: 'boss',
    name: 'Giải thích Scrum cho sếp',
    blurb: 'Khi cần nói rõ vai trò và luật chơi với lãnh đạo.',
    conceptIds: ['definition', 'product-owner', 'sprint', 'cancel-sprint', 'increment'],
    facts: [
      'Cả tổ chức phải tôn trọng quyết định của Product Owner.',
      'Chỉ Product Owner có quyền huỷ Sprint, khi Sprint Goal trở nên lỗi thời.',
      'Sprint Review không bao giờ được xem như một chốt chặn của việc phát hành giá trị.',
      'Cơ cấu Scrum không thể thay đổi: thực hiện một vài phần thì kết quả không phải là Scrum.'
    ]
  },
  {
    id: 'dod',
    name: 'Bàn về Định Nghĩa về Sự Hoàn Tất (DoD)',
    blurb: 'Thống nhất thế nào là "xong".',
    conceptIds: ['dod', 'increment', 'transparency'],
    facts: [
      'DoD là mô tả chính thức về trạng thái của Increment khi nó thoả quy chuẩn chất lượng.',
      'Hạng mục không thoả DoD không thể phát hành và quay về Product Backlog.',
      'Nếu DoD là tiêu chuẩn của tổ chức thì mọi Scrum Team phải tuân thủ như yêu cầu tối thiểu.',
      'Nếu nhiều Scrum Teams cùng làm một sản phẩm, họ phải cùng định ra và tuân thủ một DoD chung.'
    ]
  }
]

/** Quota theo loại cho một lượt chuẩn bị (~7 thẻ, 3 phút). */
const QUOTA: [Card['type'][], number][] = [
  [['concept', 'didyouknow'], 2],
  [['myth'], 1],
  [['scenario'], 2],
  [['quiz'], 2]
]

export function pickMeetingCards(cards: Card[], meeting: Meeting, srs: Record<string, SrsState>, rng: Rng = Math.random, n = 7): Card[] {
  const pool = cards.filter((c) => meeting.conceptIds.includes(c.conceptId) && c.type !== 'outside')
  const rank = (c: Card) => (srs[c.id] ? (srs[c.id].lastGrade === 'again' ? 0 : 2) : 1) + rng() * 0.9
  const sorted = pool.slice().sort((a, b) => rank(a) - rank(b))
  const picked: Card[] = []
  for (const [types, q] of QUOTA) {
    for (const c of sorted.filter((x) => types.includes(x.type)).slice(0, q)) picked.push(c)
  }
  for (const c of sorted) {
    if (picked.length >= n) break
    if (!picked.includes(c)) picked.push(c)
  }
  return interleave(picked.slice(0, n).map((c) => [c]))
}
