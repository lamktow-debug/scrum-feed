// Tự đánh giá "team tôi đang làm Scrum đến đâu". Mỗi mục là một điều sách Scrum Guide 2020 mô tả.
export interface AssessItem {
  id: string
  conceptId: string
  /** phát biểu cần tự chấm: team mình có đúng như vậy không */
  text: string
}

export const ASSESS_ITEMS: AssessItem[] = [
  { id: 'a-team-size', conceptId: 'scrum-team', text: 'Team nhỏ gọn (thường 10 người hoặc ít hơn), không chia đội con.' },
  { id: 'a-selfmanage', conceptId: 'scrum-team', text: 'Team tự quyết định ai làm gì, khi nào và như thế nào, không phải sếp giao từng việc.' },
  { id: 'a-po-one', conceptId: 'product-owner', text: 'Có một Product Owner là một người, không phải một hội đồng.' },
  { id: 'a-po-respect', conceptId: 'product-owner', text: 'Quyết định về nội dung và thứ tự Product Backlog của Product Owner được cả tổ chức tôn trọng.' },
  { id: 'a-sm', conceptId: 'scrum-master', text: 'Scrum Master giúp mọi người hiểu và thực hành Scrum, thay vì đóng vai quản lý giao việc.' },
  { id: 'a-pb', conceptId: 'product-backlog', text: 'Mọi việc của team đều đi ra từ một Product Backlog có thứ tự, không từ yêu cầu ngoài luồng.' },
  { id: 'a-estimate', conceptId: 'product-backlog', text: 'Developers (người trực tiếp làm) là người ước lượng độ lớn công việc.' },
  { id: 'a-pgoal', conceptId: 'product-goal', text: 'Có Product Goal rõ ràng mà cả team biết và dùng để lập kế hoạch.' },
  { id: 'a-sprint-len', conceptId: 'sprint', text: 'Sprint có độ dài cố định, tối đa một tháng, và Sprint mới bắt đầu ngay sau Sprint trước.' },
  { id: 'a-sprint-change', conceptId: 'sprint', text: 'Trong Sprint, việc chèn thêm hay đổi phạm vi không làm hại Sprint Goal và chất lượng.' },
  { id: 'a-cancel', conceptId: 'cancel-sprint', text: 'Chỉ Product Owner quyết định huỷ Sprint, và chỉ khi Sprint Goal trở nên lỗi thời.' },
  { id: 'a-planning', conceptId: 'sprint-planning', text: 'Sprint Planning có Sprint Goal được cả team thống nhất, và Developers tự lập kế hoạch làm việc.' },
  { id: 'a-daily', conceptId: 'daily-scrum', text: 'Daily Scrum kéo dài 15 phút, dành cho Developers, tập trung vào Sprint Goal chứ không phải họp báo cáo cho quản lý.' },
  { id: 'a-review', conceptId: 'sprint-review', text: 'Sprint Review là buổi làm việc hai chiều với các bên liên quan, không chỉ là demo một chiều.' },
  { id: 'a-retro', conceptId: 'sprint-retro', text: 'Sprint Retrospective thường xuyên cho ra thay đổi cụ thể để cải thiện hiệu quả.' },
  { id: 'a-sprint-backlog', conceptId: 'sprint-backlog', text: 'Sprint Backlog là kế hoạch của Developers và được họ cập nhật xuyên suốt Sprint.' },
  { id: 'a-dod', conceptId: 'dod', text: 'Có Định Nghĩa về Sự Hoàn Tất rõ ràng, việc chưa đạt thì không tính là xong và không được phát hành.' },
  { id: 'a-increment', conceptId: 'increment', text: 'Mỗi Sprint tạo ra ít nhất một Increment sử dụng được.' },
  { id: 'a-transparency', conceptId: 'transparency', text: 'Tiến độ và vấn đề được nói rõ cho cả người làm lẫn người nhận kết quả.' }
]

export const RATING_LABEL = ['Chưa đúng', 'Một phần', 'Đúng'] as const

export interface AssessSummary {
  answered: number
  total: number
  /** 0..1 trên các mục đã chấm */
  score: number
  /** mục còn lệch (< 2), chưa đúng trước */
  gaps: (AssessItem & { rating: number })[]
}

export function summarizeAssess(ratings: Record<string, number>): AssessSummary {
  const done = ASSESS_ITEMS.filter((i) => ratings[i.id] !== undefined)
  const score = done.length ? done.reduce((n, i) => n + ratings[i.id], 0) / (done.length * 2) : 0
  const gaps = done
    .filter((i) => ratings[i.id] < 2)
    .map((i) => ({ ...i, rating: ratings[i.id] }))
    .sort((a, b) => a.rating - b.rating)
  return { answered: done.length, total: ASSESS_ITEMS.length, score, gaps }
}
