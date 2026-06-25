'use client'

import Link from 'next/link'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { hasSupabaseEnv, supabase } from '@/lib/supabase'
import type { BookRecord } from '@/lib/types'
import Guestbook from './Guestbook'

const palette = [
  'linear-gradient(180deg, #f8c8c5 0%, #ef9f98 100%)',
  'linear-gradient(180deg, #c7e7f5 0%, #7ebdd8 100%)',
  'linear-gradient(180deg, #f8e3b2 0%, #e6bc63 100%)',
  'linear-gradient(180deg, #d6ecc0 0%, #99c36f 100%)',
  'linear-gradient(180deg, #d7d6ff 0%, #9190d8 100%)',
  'linear-gradient(180deg, #ffe3c4 0%, #ebaf74 100%)',
]

const sampleBooks: BookRecord[] = [
  {
    id: 'sample-1',
    category: 'camellia-seasons',
    title: '봄바람 도서관',
    subtitle: '동백사계',
    author_name: '4학년 김하늘',
    grade_label: '4학년',
    description: '따뜻한 봄바람을 따라 책 속 모험이 시작되는 이야기입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: true,
    sort_order: 0,
    created_at: '',
  },
  {
    id: 'sample-2',
    category: 'camellia-seasons',
    title: '여름 바다 우체국',
    subtitle: '동백사계',
    author_name: '5학년 이지안',
    grade_label: '5학년',
    description: '파도 소리와 함께 마음을 전하는 여름 편지 이야기입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: true,
    sort_order: 1,
    created_at: '',
  },
  {
    id: 'sample-3',
    category: 'camellia-seasons',
    title: '가을 숲 산책',
    subtitle: '동백사계',
    author_name: '3학년 박서우',
    grade_label: '3학년',
    description: '낙엽이 쌓인 숲길에서 발견한 작은 우정의 순간을 담았습니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: true,
    sort_order: 2,
    created_at: '',
  },
  {
    id: 'sample-4',
    category: 'camellia-seasons',
    title: '겨울 별빛 수업',
    subtitle: '동백사계',
    author_name: '6학년 최유빈',
    grade_label: '6학년',
    description: '조용한 겨울밤 교실에서 펼쳐지는 반짝이는 상상 이야기입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: true,
    sort_order: 3,
    created_at: '',
  },
  {
    id: 'sample-5',
    category: 'grade',
    title: '구름 위의 피아노',
    subtitle: '학년 작품',
    author_name: '2학년 정다온',
    grade_label: '2학년',
    description: '하늘 위에서 피아노를 연주하는 아이의 하루를 그린 그림책입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: false,
    sort_order: 4,
    created_at: '',
  },
  {
    id: 'sample-6',
    category: 'grade',
    title: '달님에게 편지',
    subtitle: '학년 작품',
    author_name: '1학년 한지우',
    grade_label: '1학년',
    description: '달님에게 전하고 싶은 마음을 편지 형식으로 담았습니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: false,
    sort_order: 5,
    created_at: '',
  },
  {
    id: 'sample-7',
    category: 'club',
    title: '마음을 안아주는 곰',
    subtitle: '쓰담쓰담 동아리 작품',
    author_name: '쓰담쓰담 동아리',
    grade_label: '쓰담쓰담 동아리',
    description: '서로의 마음을 토닥여 주는 동아리 친구들의 이야기입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: false,
    sort_order: 6,
    created_at: '',
  },
  {
    id: 'sample-8',
    category: 'club',
    title: '반짝이는 마음 지도',
    subtitle: '쓰담쓰담 동아리 작품',
    author_name: '쓰담쓰담 동아리',
    grade_label: '쓰담쓰담 동아리',
    description: '마음을 표현하는 방법을 한 권의 책으로 정리한 동아리 작품입니다.',
    creator_url: '#',
    embed_code: null,
    cover_url: null,
    featured: false,
    sort_order: 7,
    created_at: '',
  },
]

function BookCard({ book, index }: { book: BookRecord; index: number }) {
  const imageOnlyCard = book.category === 'camellia-seasons'

  return (
    <article className="group relative flex w-full min-w-0 flex-col overflow-hidden rounded-[28px] border border-[#ecdcc5] bg-[#fffaf3] p-4 shadow-[0_24px_70px_rgba(145,104,57,0.14)] transition duration-300 hover:-translate-y-2">
      <div className="absolute inset-x-3 top-0 h-4 rounded-b-2xl opacity-70" style={{ background: palette[index % palette.length] }} />
      <div className="relative aspect-[118/170] w-full overflow-hidden rounded-[22px] border border-white/60 bg-[#f6efe4] shadow-inner">
        {book.cover_url ? (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,#fffdf9_0%,#f4eadc_100%)] p-2">
            <img src={book.cover_url} alt={book.title} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.02]" />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center bg-[linear-gradient(180deg,#f6efe4_0%,#f0e6d7_100%)]">
            <div className="h-[82%] w-[76%] rounded-[12px] border border-dashed border-[#d7c2a8] bg-white/35 shadow-inner" />
          </div>
        )}
        <div className="absolute inset-y-0 left-0 w-4 bg-[rgba(113,74,39,0.14)]" />
      </div>

      <div className="mt-3 flex w-full flex-1 flex-col justify-end">
        {book.description ? (
          <p className="mb-3 line-clamp-2 text-center text-sm leading-6 text-[#6d5948]">
            {book.description}
          </p>
        ) : null}
        <div className="flex justify-center">
          {book.featured && !imageOnlyCard ? <span className="sr-only">추천 작품</span> : null}
          <div className="flex justify-center">
            <Link href={book.creator_url} target="_blank" className="rounded-full bg-[#5f8a46] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4d7436]">
              책 열어보기
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function GalleryHome() {
  const [books, setBooks] = useState<BookRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const deferredSearch = useDeferredValue(search)

  useEffect(() => {
    let cancelled = false

    async function loadBooks() {
      if (!supabase) {
        setError('Supabase 환경 변수가 연결되면 실제 전시 작품이 여기에 표시됩니다.')
        setLoading(false)
        return
      }

      const { data, error: queryError } = await supabase
        .from('camellia_books')
        .select('*')
        .order('featured', { ascending: false })
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (cancelled) return

      if (queryError) {
        setError('작품을 불러오지 못했습니다. Supabase 설정과 RLS 정책을 확인해주세요.')
        setLoading(false)
        return
      }

      setBooks(data ?? [])
      setLoading(false)
    }

    loadBooks()

    return () => {
      cancelled = true
    }
  }, [])

  const visibleBooks = books.length ? books : sampleBooks

  const filteredBooks = useMemo(() => {
    const keyword = deferredSearch.trim().toLowerCase()
    if (!keyword) return visibleBooks

    return visibleBooks.filter((book) =>
      [book.title, book.subtitle, book.author_name, book.grade_label, book.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    )
  }, [visibleBooks, deferredSearch])

  const camelliaBooks = filteredBooks.filter((book) => book.category === 'camellia-seasons').slice(0, 4)
  const gradeBooks = filteredBooks.filter((book) => book.category === 'grade')
  const clubBooks = filteredBooks.filter((book) => book.category === 'club')

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#fffdf7_0%,#fff6eb_42%,#f7ead8_100%)] text-[#3d2c20]">
      <section className="relative overflow-hidden px-4 pb-10 pt-8 sm:px-6 lg:px-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(255,255,255,0.96),transparent_16%),radial-gradient(circle_at_85%_16%,rgba(255,255,255,0.9),transparent_18%),radial-gradient(circle_at_20%_85%,rgba(255,214,204,0.46),transparent_10%),radial-gradient(circle_at_75%_80%,rgba(255,222,196,0.4),transparent_16%)]" />
        <div className="mx-auto max-w-7xl rounded-[36px] border border-white/70 bg-white/75 px-5 py-6 shadow-[0_30px_90px_rgba(173,126,78,0.12)] backdrop-blur md:px-8">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[#7b6655]">
              <p className="font-semibold">우리들의 이야기, 책이 되다</p>
              <p>연구학교 결과물을 전시하는 감성 북 갤러리</p>
            </div>

            <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <div className="mb-5 flex items-center gap-4">
                  <img src="/camellia.svg" alt="동백꽃 장식" className="h-18 w-18 sm:h-24 sm:w-24" />
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.35em] text-[#ca7d62]">Camellia Seasons</p>
                    <h1 className="font-['Nanum_Myeongjo'] text-4xl font-extrabold leading-tight text-[#2f5f39] sm:text-6xl">
                      동백 북 갤러리
                    </h1>
                  </div>
                </div>
                <p className="max-w-2xl text-lg leading-8 text-[#5f4d3e]">
                  학생들이 만든 책을 따뜻한 책장 위에 전시하는 온라인 전시관입니다. 연구학교의 배움, 상상력, 그리고 우리 반의 계절을 한 권 한 권 정성스럽게 소개합니다.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href="#shelf" className="rounded-full bg-[#5f8a46] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_30px_rgba(95,138,70,0.25)] transition hover:bg-[#4b7136]">작품 둘러보기</a>
                  <a href="#featured" className="rounded-full border border-[#dec9ae] bg-white/80 px-6 py-3 text-sm font-bold text-[#77553b] transition hover:bg-[#fff8ee]">인기 작품 보기</a>
                </div>
              </div>

              <div className="relative flex items-end justify-center">
                <div className="absolute -right-2 top-0 rounded-full bg-white/85 px-4 py-2 text-sm font-semibold text-[#7b6655] shadow-lg">학생들이 만든 책을 온라인으로 만나요!</div>
                <div className="relative mt-12 w-full max-w-[520px] rounded-[32px] bg-[linear-gradient(180deg,#fff9f2_0%,#fff2df_100%)] p-6 shadow-[0_25px_80px_rgba(176,128,79,0.18)]">
                  <img src="/open-book.svg" alt="열린 책 일러스트" className="absolute right-2 top-2 h-24 w-24 rotate-6 opacity-95" />
                  <div className="rounded-[28px] border border-[#f0ddc7] bg-white/85 p-4 shadow-inner">
                    <div className="flex items-end gap-3">
                      {[0, 1, 2, 3, 4].map((item) => (
                        <div
                          key={item}
                          className="relative flex-1 rounded-t-[18px] border border-white/60 shadow-md"
                          style={{
                            height: `${170 - item * 14}px`,
                            background: palette[item],
                          }}
                        >
                          <div className="absolute inset-y-0 left-0 w-3 rounded-l-[18px] bg-[rgba(255,255,255,0.22)]" />
                        </div>
                      ))}
                      <div className="relative w-[34%] -rotate-2 rounded-[18px] border-4 border-white bg-[#d4efef] p-4 shadow-xl">
                        <div className="rounded-[14px] bg-white/75 p-4 text-center">
                          <p className="font-['Nanum_Myeongjo'] text-lg font-extrabold text-[#46635b]">우리들의 이야기</p>
                          <p className="mt-2 text-sm text-[#67837b]">학생 작가 작품집</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 h-5 rounded-full bg-[linear-gradient(180deg,#c18e58_0%,#9d6d3f_100%)] shadow-[0_12px_20px_rgba(116,73,37,0.2)]" />
                  </div>
                </div>
              </div>
            </div>

            <nav className="grid gap-3 rounded-[24px] border border-[#efe1cf] bg-[#fff9f1] p-3 text-sm font-semibold text-[#7a624d] sm:grid-cols-2 lg:grid-cols-6">
              {[
                ['홈', '#top'],
                ['동백사계', '#camellia-seasons'],
                ['학년 작품', '#grade-books'],
                ['쓰담쓰담 동아리 작품', '#club-books'],
                ['방명록', '#guestbook'],
                ['관리자', '/admin'],
              ].map(([label, href]) => (
                <a key={label} href={href} className="rounded-2xl px-4 py-3 text-center transition hover:bg-white hover:text-[#c86852]">
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <section id="camellia-seasons" className="px-4 pb-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl rounded-[34px] border border-[#ecdcc5] bg-white/80 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)]">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-bold tracking-[0.2em] text-[#cd8264]">CAMELLIA SEASONS</p>
              <h2 className="mt-2 font-['Nanum_Myeongjo'] text-3xl font-extrabold text-[#315a38]">동백사계 책장</h2>
              <p className="mt-2 text-[#6f5a49]">메뉴 아래에서 바로 보이는 대표 책 4권을 고정해 전시합니다.</p>
            </div>
            <div className="w-full max-w-sm">
              <label className="sr-only" htmlFor="search-books">작품 검색</label>
              <input
                id="search-books"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="책 제목, 학년, 학생 이름으로 검색"
                className="w-full rounded-full border border-[#e8d8c0] bg-[#fffaf4] px-5 py-3 text-sm text-[#5f4d3e] outline-none transition placeholder:text-[#b19883] focus:border-[#d59272] focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-4">
            {camelliaBooks.map((book, index) => (
              <BookCard key={book.id} book={book} index={index} />
            ))}
            {!loading && filteredBooks.length === 0 ? (
              <div className="col-span-full rounded-[28px] border border-dashed border-[#e5ceb4] bg-[#fff7ed] px-6 py-16 text-center text-[#856c57]">
                아직 전시된 책이 없어요. 관리자 페이지에서 첫 작품을 올려보세요.
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section id="grade-books" className="px-4 pb-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl rounded-[34px] border border-[#ecdcc5] bg-white/85 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)]">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-['Nanum_Myeongjo'] text-3xl font-extrabold text-[#315a38]">학년 작품</h2>
              <p className="mt-2 text-[#6f5a49]">학년별 결과물을 한눈에 볼 수 있도록 모아두었습니다.</p>
            </div>
            <span className="rounded-full bg-[#fff1df] px-4 py-2 text-sm font-semibold text-[#b06e3e]">총 {gradeBooks.length}권</span>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-[320px] animate-pulse rounded-[28px] bg-[#f4e7d5]" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {gradeBooks.map((book, index) => (
                <BookCard key={book.id} book={book} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="club-books" className="px-4 pb-14 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl rounded-[34px] border border-[#ecdcc5] bg-white/85 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)]">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-['Nanum_Myeongjo'] text-3xl font-extrabold text-[#315a38]">쓰담쓰담 동아리 작품</h2>
              <p className="mt-2 text-[#6f5a49]">동아리에서 만든 작품을 따로 모아 볼 수 있습니다.</p>
            </div>
            <span className="rounded-full bg-[#fff1df] px-4 py-2 text-sm font-semibold text-[#b06e3e]">총 {clubBooks.length}권</span>
          </div>

          {clubBooks.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {clubBooks.map((book, index) => (
                <BookCard key={book.id} book={book} index={index} />
              ))}
            </div>
          ) : (
            <div className="rounded-[28px] border border-dashed border-[#e5ceb4] bg-[#fff7ed] px-6 py-16 text-center text-[#856c57]">
              아직 등록된 쓰담쓰담 동아리 작품이 없어요.
            </div>
          )}
          {error ? <p className="mt-6 rounded-2xl bg-[#fff1ef] px-4 py-3 text-sm text-[#b25645]">{error}</p> : null}
          {!hasSupabaseEnv ? (
            <p className="mt-6 rounded-2xl bg-[#eef7eb] px-4 py-3 text-sm text-[#49663a]">`.env.local`에 Supabase 공개 키를 넣으면 실제 전시 데이터가 연결됩니다.</p>
          ) : null}
        </div>
      </section>

      <Guestbook />
    </main>
  )
}
