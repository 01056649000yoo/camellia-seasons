# Camellia Seasons

연구학교 결과물을 책장처럼 전시하는 정적 웹사이트입니다. 메인 페이지는 감성적인 전시 경험에 집중했고, 관리자 페이지는 Book Creator 링크와 embed 코드를 등록하는 흐름으로 단순화했습니다.

## 핵심 구성

- 정적 배포: `next.config.ts`에서 `output: 'export'` 설정
- 데이터 저장: Supabase `books` 테이블
- 관리자 로그인: Supabase Auth + `admin_users` 테이블 기반 권한 체크
- 표지 자동 반영: Book Creator의 embed 코드에서 표지 이미지 URL과 작품 링크를 자동 추출

## 빠른 시작

1. `.env.example`를 참고해 `.env.local`을 만듭니다.
2. `supabase-schema.sql`을 Supabase SQL Editor에서 실행합니다.
3. Supabase Auth에서 관리자 계정을 1개 생성합니다.
4. 생성된 사용자 `id`를 `admin_users` 테이블에 넣습니다.
5. `npm install`
6. `npm run dev`

## Book Creator 표지 자동 반영

정적 호스팅에서는 브라우저 보안 때문에 공유 링크만으로 표지 이미지를 안정적으로 수집하기 어렵습니다. 그래서 관리자 페이지는 Book Creator의 **embed 코드**를 붙여넣으면 그 안의 표지 이미지 URL과 링크를 파싱해 자동 입력하도록 만들었습니다.

## 배포

- 정적 빌드: `npm run build`
- 결과물 위치: `out/`
