'use client'

import { FormEvent, useEffect, useState } from 'react'
import { hasSupabaseEnv, supabase } from '@/lib/supabase'
import type { GuestbookEntry } from '@/lib/types'

const NAME_MAX = 30
const MESSAGE_MAX = 500

function formatDate(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}

export default function Guestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [password, setPassword] = useState('')
  const [trap, setTrap] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  async function loadEntries() {
    if (!supabase) {
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('guestbook_entries')
      .select('id, name, message, approved, created_at, approved_at')
      .eq('approved', true)
      .order('created_at', { ascending: false })
      .limit(50)
    if (!error && data) setEntries(data as GuestbookEntry[])
    setLoading(false)
  }

  useEffect(() => {
    loadEntries()
  }, [])

  useEffect(() => {
    if (!supabase) return
    let active = true

    async function refreshAdminFlag(userId: string | null) {
      if (!supabase) return
      if (!userId) {
        if (active) setIsAdmin(false)
        return
      }
      const { data } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle()
      if (active) setIsAdmin(Boolean(data))
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      refreshAdminFlag(session?.user.id ?? null)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      refreshAdminFlag(session?.user.id ?? null)
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    if (trap) return

    const trimmedName = name.trim()
    const trimmedMessage = message.trim()
    if (!trimmedName || !trimmedMessage) {
      setNotice('이름과 메시지를 모두 입력해 주세요.')
      return
    }
    if (!/^[0-9]{4}$/.test(password)) {
      setNotice('비밀번호는 숫자 4자리로 입력해 주세요.')
      return
    }

    setSubmitting(true)
    setNotice('등록 중입니다...')

    const { error } = await supabase.rpc('submit_guestbook_entry', {
      p_name: trimmedName,
      p_message: trimmedMessage,
      p_password: password,
    })

    setSubmitting(false)
    if (error) {
      setNotice(`등록에 실패했습니다: ${error.message}`)
      return
    }

    setName('')
    setMessage('')
    setPassword('')
    setNotice('관리자 승인 후 공개됩니다. 따뜻한 말씀 감사합니다.')
  }

  async function handleAdminDelete(entry: GuestbookEntry) {
    if (!supabase) return
    if (!window.confirm(`관리자 권한으로 "${entry.name}"님의 글을 삭제할까요?`)) return
    setDeletingId(entry.id)
    const { error } = await supabase.from('guestbook_entries').delete().eq('id', entry.id)
    setDeletingId(null)
    if (error) {
      window.alert(`삭제에 실패했습니다: ${error.message}`)
      return
    }
    setEntries((current) => current.filter((e) => e.id !== entry.id))
  }

  async function handleSelfDelete(entry: GuestbookEntry) {
    if (!supabase) return
    const pw = window.prompt(`"${entry.name}"님의 글을 삭제하려면 등록 시 입력한 4자리 비밀번호를 입력해 주세요.`)
    if (pw === null) return
    if (!/^[0-9]{4}$/.test(pw)) {
      window.alert('비밀번호는 숫자 4자리입니다.')
      return
    }

    setDeletingId(entry.id)
    const { data, error } = await supabase.rpc('delete_guestbook_entry', {
      p_id: entry.id,
      p_password: pw,
    })
    setDeletingId(null)

    if (error) {
      window.alert(`삭제에 실패했습니다: ${error.message}`)
      return
    }
    if (!data) {
      window.alert('비밀번호가 일치하지 않습니다.')
      return
    }
    setEntries((current) => current.filter((e) => e.id !== entry.id))
  }

  return (
    <section id="guestbook" className="px-4 pb-14 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl rounded-[34px] border border-[#ecdcc5] bg-white/85 p-6 shadow-[0_22px_60px_rgba(165,115,66,0.09)] lg:p-8">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="rounded-[28px] bg-[linear-gradient(180deg,#fff8ef_0%,#fff2de_100%)] p-6">
            <p className="text-sm font-bold tracking-[0.2em] text-[#cd8264]">GUESTBOOK</p>
            <h2 className="mt-3 font-['Nanum_Myeongjo'] text-3xl font-extrabold text-[#2f5f39]">방명록을 남겨주세요</h2>
            <p className="mt-4 leading-8 text-[#5f4d3e]">
              전시를 본 소감, 응원의 한마디를 남겨주세요. 관리자가 확인한 뒤 공개됩니다. 본인이 직접 삭제할 수 있도록 4자리 숫자 비밀번호를 함께 입력해 주세요.
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <label className="block text-sm text-[#6b5645]">
                필명
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
                  type="text"
                  required
                  maxLength={NAME_MAX}
                  placeholder="이름 또는 닉네임"
                  className="mt-2 w-full rounded-2xl border border-[#e6d6bf] bg-white px-4 py-3 outline-none transition focus:border-[#cf8b6b]"
                />
                <span className="mt-1 block text-right text-xs text-[#a8917a]">{name.length}/{NAME_MAX}</span>
              </label>

              <label className="block text-sm text-[#6b5645]">
                비밀번호 (숫자 4자리)
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  required
                  placeholder="0000"
                  className="mt-2 w-full rounded-2xl border border-[#e6d6bf] bg-white px-4 py-3 tracking-widest outline-none transition focus:border-[#cf8b6b]"
                />
              </label>

              <label className="block text-sm text-[#6b5645]">
                메시지
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
                  rows={4}
                  required
                  maxLength={MESSAGE_MAX}
                  placeholder="따뜻한 말씀을 남겨주세요."
                  className="mt-2 w-full rounded-[20px] border border-[#e6d6bf] bg-white px-4 py-3 outline-none transition focus:border-[#cf8b6b]"
                />
                <span className="mt-1 block text-right text-xs text-[#a8917a]">{message.length}/{MESSAGE_MAX}</span>
              </label>

              <input
                type="text"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <button
                disabled={submitting || !hasSupabaseEnv}
                className="w-full rounded-full bg-[#5f8a46] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#4b7136] disabled:cursor-not-allowed disabled:bg-[#aac19a]"
              >
                {submitting ? '등록 중...' : '방명록 남기기'}
              </button>
            </form>

            {notice ? <p className="mt-4 rounded-2xl bg-[#fff4ec] px-4 py-3 text-sm text-[#a05e3f]">{notice}</p> : null}
          </section>

          <section className="rounded-[28px] border border-[#efe0ca] bg-white p-6">
            <div className="flex items-end justify-between gap-4">
              <h3 className="font-['Nanum_Myeongjo'] text-2xl font-extrabold text-[#3b2c20]">받은 방명록</h3>
              <span className="rounded-full bg-[#fff1df] px-3 py-1 text-xs font-semibold text-[#b06e3e]">총 {entries.length}개</span>
            </div>

            <div className="mt-5 space-y-3">
              {loading ? (
                <p className="rounded-2xl border border-dashed border-[#e6d6bf] bg-[#fffaf4] px-4 py-8 text-center text-sm text-[#8a735f]">불러오는 중입니다...</p>
              ) : entries.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#e6d6bf] bg-[#fffaf4] px-4 py-8 text-center text-sm text-[#8a735f]">아직 등록된 방명록이 없습니다. 첫 메시지를 남겨주세요.</p>
              ) : (
                entries.map((entry) => (
                  <article key={entry.id} className="rounded-[20px] border border-[#efe0ca] bg-[#fffaf4] px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-[#3b2c20]">{entry.name}</p>
                      <span className="text-xs text-[#a8917a]">{formatDate(entry.created_at)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#5f4d3e]">{entry.message}</p>
                    <div className="mt-2 flex justify-end gap-3">
                      {isAdmin ? (
                        <button
                          onClick={() => handleAdminDelete(entry)}
                          disabled={deletingId === entry.id}
                          className="text-xs font-semibold text-[#b25645] underline underline-offset-4 transition hover:text-[#8c3f2f] disabled:opacity-60"
                        >
                          {deletingId === entry.id ? '삭제 중...' : '관리자 삭제'}
                        </button>
                      ) : null}
                      <button
                        onClick={() => handleSelfDelete(entry)}
                        disabled={deletingId === entry.id}
                        className="text-xs text-[#a8917a] underline underline-offset-4 transition hover:text-[#b56448] disabled:opacity-60"
                      >
                        {deletingId === entry.id ? '삭제 중...' : '내 글 삭제'}
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
