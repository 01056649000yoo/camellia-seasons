export type BookCategory = 'camellia-seasons' | 'grade' | 'club'

export interface BookRecord {
  id: string
  category: BookCategory
  title: string
  subtitle: string | null
  author_name: string
  grade_label: string | null
  description: string | null
  creator_url: string
  embed_code: string | null
  cover_url: string | null
  featured: boolean
  sort_order: number
  created_at: string
}

export interface BookDraft {
  category: BookCategory
  description: string
  creator_url: string
  cover_url: string
}

export const emptyDraft: BookDraft = {
  category: 'grade',
  description: '',
  creator_url: '',
  cover_url: '',
}

export interface GuestbookEntry {
  id: string
  name: string
  message: string
  approved: boolean
  created_at: string
  approved_at: string | null
}
