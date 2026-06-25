'use client'

import { ChangeEvent, FormEvent, useEffect, useId, useState } from 'react'
import { hasSupabaseEnv, supabase } from '@/lib/supabase'
import { emptyDraft, type BookCategory, type BookDraft, type BookRecord, type GuestbookEntry } from '@/lib/types'

const categoryOptions: Array<{ value: BookCategory; label: string }> = [
  { value: 'camellia-seasons', label: '동백사계' },
  { value: 'grade', label: '학년 작품' },
  { value: 'club', label: '쓰담쓰담 동아리 작품' },
]

function categoryLabel(category: BookCategory) {
  return categoryOptions.find((option) => option.value === category)?.label ?? '학년 작품'
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }
      reject(new Error('이미지를 읽지 못했습니다.'))
    }
    reader.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'))
    reader.readAsDataURL(file)
  })
}

function createTitleFromSource(category: BookCategory, creatorUrl: string) {
  try {
    const url = new URL(creatorUrl)
    const lastSegment = url.pathname.split('/').filter(Boolean).at(-1)
    if (lastSegment) return decodeURIComponent(lastSegment).replace(/[-_]/g, ' ')
  } catch {
    return `${categoryLabel(category)} 작품`
  }

  return `${categoryLabel(category)} 작품`
}

async function checkAdminAccess(userId: string) {
  if (!supabase) return false

  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) return false
  return Boolean(data)
}

export default function AdminStudio() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [draft, setDraft] = useState<BookDraft>(emptyDraft)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [books, setBooks] = useState<BookRecord[]>([])
  const [guestbookEntries, setGuestbookEntries] = useState<GuestbookEntry[]>([])
  const [guestbookFilter, setGuestbookFilter] = useState<'pending' | 'approved' | 'all'>('pending')
  const [guestbookBusyId, setGuestbookBusyId] = useState<string | null>(null)
  const fileInputId = useId()

  const camelliaCount = books.filter((book) => book.category === 'camellia-seasons').length
  const gradeCount = books.filter((book) => book.category === 'grade').length
  const clubCount = books.filter((book) => book.category === 'club').length

  async function loadBooks() {
    if (!supabase) return

    const { data, error } = await supabase
      .from('camellia_books')
      .select('*')
      .order('category', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) {
      setStatus('전시 목록을 불러오지 못했습니다.')
      return
    }

    setBooks(data ?? [])
  }

  async function loadGuestbook() {
    if (!supabase) return
    const { data, error } = await supabase
      .from('guestbook_entries')
      .select('id, name, message, approved, created_at, approved_at')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) {
      setStatus('방명록을 불러오지 못했습니다.')
      return
    }
    setGuestbookEntries((data ?? []) as GuestbookEntry[])
  }

  async function handleApproveEntry(id: string) {
    if (!supabase) return
    setGuestbookBusyId(id)
    const { error } = await supabase.rpc('approve_guestbook_entry', { p_id: id })
    setGuestbookBusyId(null)
    if (error) {
      setStatus(`승인에 실패했습니다: ${error.message}`)
      return
    }
    setStatus('방명록을 승인했습니다.')
    await loadGuestbook()
  }

  async function handleDeleteEntry(id: string) {
    if (!supabase) return
    if (!window.confirm('이 방명록을 삭제할까요?')) return
    setGuestbookBusyId(id)
    const { error } = await supabase.from('guestbook_entries').delete().eq('id', id)
    setGuestbookBusyId(null)
    if (error) {
      setStatus(`삭제에 실패했습니다: ${error.message}`)
      return
    }
    setStatus('방명록을 삭제했습니다.')
    await loadGuestbook()
  }

  useEffect(() => {
    let mounted = true

    async function boot() {
      if (!hasSupabaseEnv || !supabase) {
        setStatus('먼저 `.env.local`에 Supabase 공개 키를 넣어주세요.')
        setLoading(false)
        return
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!mounted) return

      if (!session) {
        setLoading(false)
        return
      }

      const allowed = await checkAdminAccess(session.user.id)
      if (!mounted) return

      setIsAdmin(allowed)
      setEmail(session.user.email ?? '')
      if (allowed) {
        await Promise.all([loadBooks(), loadGuestbook()])
      } else {
        setStatus('이 계정은 관리자 권한이 없습니다.')
      }
      setLoading(false)
    }

    boot()

    return () => {
      mounted = false
    }
  }, [])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    setSubmitting(true)
    setStatus('로그인 중입니다...')

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error || !data.user) {
      setStatus('로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.')
      setSubmitting(false)
      return
    }

    const allowed = await checkAdminAccess(data.user.id)
    setIsAdmin(allowed)
    setSubmitting(false)

    if (!allowed) {
      setStatus('로그인은 되었지만 관리자 권한이 없습니다.')
      return
    }

    setStatus('관리자 스튜디오에 입장했습니다.')
    await Promise.all([loadBooks(), loadGuestbook()])
  }

  async function handleLogout() {
    if (!supabase) return

    await supabase.auth.signOut()
    setIsAdmin(false)
    setBooks([])
    setGuestbookEntries([])
    setEditingId(null)
    setThumbnailFile(null)
    setDraft(emptyDraft)
    setStatus('로그아웃했습니다.')
  }

  function resetDraft() {
    setEditingId(null)
    setThumbnailFile(null)
    setDraft(emptyDraft)
  }

  function handleThumbnailChange(event: ChangeEvent<HTMLInputElement>) {
    setThumbnailFile(event.target.files?.[0] ?? null)
  }

  function startEdit(book: BookRecord) {
    setEditingId(book.id)
    setThumbnailFile(null)
    setDraft({
      category: book.category,
      description: book.description ?? '',
      creator_url: book.creator_url,
      cover_url: book.cover_url ?? '',
    })
    setStatus('선택한 게시물을 수정 중입니다.')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    if (!editingId && !thumbnailFile) {
      setStatus('새 게시물에는 썸네일 이미지를 올려주세요.')
      return
    }

    setSubmitting(true)
    setStatus(editingId ? '게시물을 수정하는 중입니다...' : '새 게시물을 올리는 중입니다...')

    try {
      const uploadedCoverUrl = thumbnailFile ? await fileToDataUrl(thumbnailFile) : draft.cover_url || null
      const title = createTitleFromSource(draft.category, draft.creator_url)
      const label = categoryLabel(draft.category)
      const nextSortOrder =
        draft.category === 'camellia-seasons'
          ? camelliaCount
          : draft.category === 'grade'
            ? gradeCount
            : clubCount

      const payload = {
        category: draft.category,
        title,
        subtitle: label,
        author_name: '관리자 등록',
        grade_label: label,
        description: draft.description.trim() || null,
        creator_url: draft.creator_url.trim(),
        embed_code: null,
        cover_url: uploadedCoverUrl,
        featured: draft.category === 'camellia-seasons',
        sort_order: editingId ? undefined : nextSortOrder,
      }

      const normalizedPayload = editingId
        ? {
            category: payload.category,
            title: payload.title,
            subtitle: payload.subtitle,
            author_name: payload.author_name,
            grade_label: payload.grade_label,
            description: payload.description,
            creator_url: payload.creator_url,
            embed_code: payload.embed_code,
            cover_url: payload.cover_url,
            featured: payload.featured,
          }
        : payload

      const query = editingId
        ? supabase.from('camellia_books').update(normalizedPayload).eq('id', editingId)
        : supabase.from('camellia_books').insert(normalizedPayload)

      const { error } = await query

      if (error) {
        setStatus(`저장에 실패했습니다: ${error.message}`)
        setSubmitting(false)
        return
      }

      setStatus(editingId ? '게시물을 수정했습니다.' : '게시물을 등록했습니다.')
      setSubmitting(false)
      resetDraft()
      await loadBooks()
    } catch (error) {
      const message = error instanceof Error ? error.message : '알 수 없는 오류'
      setStatus(`썸네일 처리에 실패했습니다: ${message}`)
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!supabase) return
    const confirmed = window.confirm('이 게시물을 삭제할까요?')
    if (!confirmed) return

    const { error } = await supabase.from('camellia_books').delete().eq('id', id)
    if (error) {
      setStatus('삭제에 실패했습니다.')
      return
    }

    setStatus('게시물을 삭제했습니다.')
    await loadBooks()
  }

  if (loading) {
    return <main className="min-h-screen bg-[#fbf2e7] px-4 py-10 text-center text-[#6c5a49]">관리자 스튜디오를 준비하는 중입니다...</main>
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,#fffdf7_0%,#fff2e5_45%,#f7ead8_100%)] px-4 py-10">
        <div className="mx-auto max-w-5xl rounded-[34px] border border-[#ecdcc5] bg-white/85 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)] lg:p-8">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            <section className="rounded-[28px] bg-[linear-gradient(180deg,#fff8ef_0%,#fff2de_100%)] p-6">
              <p className="text-sm font-bold tracking-[0.2em] text-[#cd8264]">ADMIN ONLY</p>
              <h1 className="mt-3 font-['Nanum_Myeongjo'] text-4xl font-extrabold text-[#2f5f39]">동백 북 갤러리 관리자 스튜디오</h1>
              <p className="mt-4 leading-8 text-[#5f4d3e]">
                관리자만 로그인해서 게시물을 올리고 수정할 수 있습니다. 이제 입력 항목은 전시 위치, 썸네일 이미지, 북크리에이터 링크만 남겨 운영을 단순하게 맞췄습니다.
              </p>
            </section>

            <section className="rounded-[28px] border border-[#efe0ca] bg-white p-6">
              <h2 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">로그인</h2>
              <p className="mt-2 text-sm text-[#7a6655]">Supabase Auth에 등록된 관리자 계정으로 로그인하세요.</p>
              <form className="mt-6 space-y-4" onSubmit={handleLogin}>
                <label className="block text-sm text-[#6b5645]">
                  이메일
                  <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className="mt-2 w-full rounded-2xl border border-[#e6d6bf] bg-[#fffaf4] px-4 py-3 outline-none transition focus:border-[#cf8b6b] focus:bg-white" />
                </label>
                <label className="block text-sm text-[#6b5645]">
                  비밀번호
                  <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required className="mt-2 w-full rounded-2xl border border-[#e6d6bf] bg-[#fffaf4] px-4 py-3 outline-none transition focus:border-[#cf8b6b] focus:bg-white" />
                </label>
                <button disabled={submitting || !hasSupabaseEnv} className="w-full rounded-full bg-[#5f8a46] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#4b7136] disabled:cursor-not-allowed disabled:bg-[#aac19a]">
                  {submitting ? '로그인 중...' : '관리자 로그인'}
                </button>
              </form>
              {status ? <p className="mt-4 rounded-2xl bg-[#fff4ec] px-4 py-3 text-sm text-[#a05e3f]">{status}</p> : null}
            </section>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#fffdf7_0%,#fff2e5_45%,#f7ead8_100%)] px-4 py-10">
      <div className="mx-auto max-w-7xl rounded-[34px] border border-[#ecdcc5] bg-white/85 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)] lg:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold tracking-[0.2em] text-[#cd8264]">CURATION STUDIO</p>
            <h1 className="mt-2 font-['Nanum_Myeongjo'] text-4xl font-extrabold text-[#2f5f39]">썸네일과 링크로 전시 관리</h1>
            <p className="mt-3 max-w-2xl leading-8 text-[#5f4d3e]">관리자는 카테고리 위치를 정하고, 썸네일 이미지를 올리고, 북크리에이터 링크만 입력하면 됩니다.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/" className="rounded-full border border-[#e6d6bf] bg-white px-5 py-3 text-sm font-semibold text-[#6d5848] transition hover:bg-[#fff8ee]">전시 보러가기</a>
            <button onClick={handleLogout} className="rounded-full bg-[#3b2c20] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2e2218]">로그아웃</button>
          </div>
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="rounded-[28px] border border-[#efe0ca] bg-[#fffaf4] p-6">
            <h2 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">{editingId ? '게시물 수정' : '새 게시물 등록'}</h2>
            <p className="mt-2 text-sm leading-7 text-[#7a6655]">카테고리, 썸네일, 링크만 입력하면 책장에 바로 반영됩니다.</p>

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-3 sm:grid-cols-3">
                {categoryOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, category: option.value }))}
                    className={`rounded-[20px] border px-4 py-4 text-sm font-semibold transition ${
                      draft.category === option.value
                        ? 'border-[#cf8b6b] bg-white text-[#b85e45] shadow-[0_10px_18px_rgba(190,120,84,0.12)]'
                        : 'border-[#e6d6bf] bg-[#fff7ef] text-[#725d4c] hover:bg-white'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="text-sm font-semibold text-[#b56448]">현재 선택: {categoryLabel(draft.category)}</p>

              <label className="block text-sm text-[#6b5645]">
                북크리에이터 링크
                <input
                  value={draft.creator_url}
                  onChange={(event) => setDraft((current) => ({ ...current, creator_url: event.target.value }))}
                  type="url"
                  required
                  placeholder="https://read.bookcreator.com/..."
                  className="mt-2 w-full rounded-2xl border border-[#e6d6bf] bg-white px-4 py-3 outline-none transition focus:border-[#cf8b6b] focus:bg-white"
                />
              </label>

              <label className="block text-sm text-[#6b5645]">
                짧은 설명
                <textarea
                  value={draft.description}
                  onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                  rows={3}
                  placeholder="책 커버 아래에 보일 간단한 설명을 입력하세요."
                  className="mt-2 w-full rounded-[20px] border border-[#e6d6bf] bg-white px-4 py-3 outline-none transition focus:border-[#cf8b6b] focus:bg-white"
                />
              </label>

              <label className="block text-sm text-[#6b5645]">
                썸네일 이미지
                <input id={fileInputId} type="file" accept="image/*" onChange={handleThumbnailChange} className="sr-only" />
                <div className="mt-2 flex items-center gap-3">
                  <label htmlFor={fileInputId} className="inline-flex cursor-pointer rounded-full bg-[#5f8a46] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4b7136]">
                    이미지 선택
                  </label>
                  <span className="text-sm text-[#8a735f]">
                    {thumbnailFile ? '이미지가 선택되었습니다.' : draft.cover_url ? '기존 이미지가 연결되어 있습니다.' : '아직 선택된 이미지가 없습니다.'}
                  </span>
                </div>
              </label>

              <div className="rounded-[24px] border border-dashed border-[#e4d4be] bg-white/70 p-4">
                <p className="text-sm font-semibold text-[#6d5848]">썸네일 미리보기</p>
                <div className="mt-4 aspect-[118/170] overflow-hidden rounded-[20px] bg-[linear-gradient(180deg,#f6efe4_0%,#f0e6d7_100%)]">
                  {thumbnailFile ? (
                    <div className="flex h-full w-full items-center justify-center p-2">
                      <img src={URL.createObjectURL(thumbnailFile)} alt="썸네일 미리보기" className="h-full w-full object-contain" />
                    </div>
                  ) : draft.cover_url ? (
                    <div className="flex h-full w-full items-center justify-center p-2">
                      <img src={draft.cover_url} alt="기존 썸네일" className="h-full w-full object-contain" />
                    </div>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="h-[82%] w-[76%] rounded-[12px] border border-dashed border-[#d7c2a8] bg-white/35 shadow-inner" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button disabled={submitting} className="rounded-full bg-[#5f8a46] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#4b7136] disabled:cursor-not-allowed disabled:bg-[#aac19a]">
                  {submitting ? '저장 중...' : editingId ? '게시물 수정' : '게시물 등록'}
                </button>
                {editingId ? <button type="button" onClick={resetDraft} className="rounded-full border border-[#e6d6bf] bg-white px-5 py-3 text-sm font-semibold text-[#6d5848] transition hover:bg-[#fff8ee]">새 입력으로 전환</button> : null}
              </div>
            </form>

            {status ? <p className="mt-4 rounded-2xl bg-[#fff4ec] px-4 py-3 text-sm text-[#a05e3f]">{status}</p> : null}
          </section>

          <section className="rounded-[28px] border border-[#efe0ca] bg-white p-6">
            <h2 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">현재 게시물</h2>
            <p className="mt-2 text-sm text-[#7a6655]">총 {books.length}개</p>

            <div className="mt-6 space-y-4">
              {books.map((book) => (
                <article key={book.id} className="flex flex-col gap-4 rounded-[24px] border border-[#efe0ca] bg-[#fffaf4] p-4 sm:flex-row">
                  <div className="h-[180px] w-full overflow-hidden rounded-[18px] bg-[#f2e2cb] sm:h-[160px] sm:w-[120px]">
                    {book.cover_url ? (
                      <img src={book.cover_url} alt={book.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <div className="h-[120px] w-[82px] rounded-[10px] border border-dashed border-[#d7c2a8] bg-white/35 shadow-inner" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">{book.title}</h3>
                      <p className="mt-2 text-sm text-[#7a6655]">{categoryLabel(book.category)}</p>
                      <a href={book.creator_url} target="_blank" className="mt-3 inline-block text-sm text-[#5f8a46] underline underline-offset-4">링크 열기</a>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button onClick={() => startEdit(book)} className="rounded-full bg-[#3b2c20] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2e2218]">수정</button>
                      <button onClick={() => handleDelete(book.id)} className="rounded-full bg-[#c86954] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#b05442]">삭제</button>
                    </div>
                  </div>
                </article>
              ))}
              {books.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#e6d6bf] bg-[#fffaf4] px-5 py-12 text-center text-[#7a6655]">아직 등록된 게시물이 없습니다.</div> : null}
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-[28px] border border-[#efe0ca] bg-white p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">방명록 모더레이션</h2>
              <p className="mt-2 text-sm text-[#7a6655]">승인한 글만 외부에 공개됩니다. 이름과 내용을 모두 확인 후 승인하세요.</p>
            </div>
            <div className="flex gap-2">
              {(['pending', 'approved', 'all'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setGuestbookFilter(key)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    guestbookFilter === key
                      ? 'border-[#cf8b6b] bg-[#fff4ec] text-[#b85e45]'
                      : 'border-[#e6d6bf] bg-white text-[#6d5848] hover:bg-[#fff8ee]'
                  }`}
                >
                  {key === 'pending' ? '대기중' : key === 'approved' ? '승인됨' : '전체'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {(() => {
              const filtered = guestbookEntries.filter((entry) =>
                guestbookFilter === 'all'
                  ? true
                  : guestbookFilter === 'pending'
                    ? !entry.approved
                    : entry.approved,
              )
              if (filtered.length === 0) {
                return (
                  <div className="rounded-[20px] border border-dashed border-[#e6d6bf] bg-[#fffaf4] px-5 py-10 text-center text-sm text-[#8a735f]">
                    {guestbookFilter === 'pending' ? '승인 대기 중인 글이 없습니다.' : '표시할 글이 없습니다.'}
                  </div>
                )
              }
              return filtered.map((entry) => (
                <article key={entry.id} className="rounded-[20px] border border-[#efe0ca] bg-[#fffaf4] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <p className="font-semibold text-[#3b2c20]">{entry.name}</p>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                          entry.approved ? 'bg-[#eef7eb] text-[#49663a]' : 'bg-[#fff1df] text-[#b06e3e]'
                        }`}
                      >
                        {entry.approved ? '공개됨' : '대기중'}
                      </span>
                    </div>
                    <span className="text-xs text-[#a8917a]">{new Date(entry.created_at).toLocaleString('ko-KR')}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#5f4d3e]">{entry.message}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!entry.approved ? (
                      <button
                        onClick={() => handleApproveEntry(entry.id)}
                        disabled={guestbookBusyId === entry.id}
                        className="rounded-full bg-[#5f8a46] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4b7136] disabled:cursor-not-allowed disabled:bg-[#aac19a]"
                      >
                        {guestbookBusyId === entry.id ? '처리 중...' : '승인'}
                      </button>
                    ) : null}
                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      disabled={guestbookBusyId === entry.id}
                      className="rounded-full bg-[#c86954] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#b05442] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      삭제
                    </button>
                  </div>
                </article>
              ))
            })()}
          </div>
        </section>
      </div>
    </main>
  )
}
