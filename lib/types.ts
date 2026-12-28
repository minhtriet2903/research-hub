// Kiểu dữ liệu dùng chung. Khi chuyển sang Supabase, mỗi kiểu tương ứng một bảng
// (members, topics, publications) với tên cột snake_case.

export type Member = {
  id: string;
  name: string;
  /** Học hàm / học vị, ví dụ "PGS.TS." */
  title: string;
  /** Vai trò trong nhóm, ví dụ "Trưởng nhóm" */
  role: string;
  bio: string;
  expertise: string[];
  email?: string;
  avatarUrl?: string;
};

export type Topic = {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** id của các thành viên phụ trách */
  leadMemberIds: string[];
};

export type PublicationType = "journal" | "conference" | "book" | "thesis";

export type Publication = {
  id: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  type: PublicationType;
  topicSlugs: string[];
  abstract: string;
  doi?: string;
  url?: string;
  /** Link tải file PDF đính kèm (Supabase Storage), nếu có */
  fileUrl?: string;
};

export type PublicationFilters = {
  q?: string;
  topic?: string;
  year?: number;
  type?: PublicationType;
};

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  journal: "Bài báo tạp chí",
  conference: "Hội nghị",
  book: "Sách / Chương sách",
  thesis: "Luận văn / Luận án",
};
