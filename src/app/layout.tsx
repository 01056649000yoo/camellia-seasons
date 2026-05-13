import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '동백 북 갤러리',
  description: '연구학교 결과물을 따뜻한 책장처럼 전시하는 정적 웹 갤러리',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body id="top">{children}</body>
    </html>
  )
}
