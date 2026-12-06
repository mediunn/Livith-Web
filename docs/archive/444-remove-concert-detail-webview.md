# [#444] 앱 전용 콘서트 상세 웹뷰 제거 — 작업 아카이브

## 결과·범위

`/app/concert/:id`의 앱 전용 상세 라우팅과 전용 본문, 관심 공연·댓글 브리지를 제거했다. 일반 웹의 콘서트·MD·셋리스트 상세와 iOS의 MD·셋리스트 웹뷰 경로를 유지했다.

## 남긴 결정

- `/app/md/:id`는 `app-md.html`로 연결한다. 별도 HTML 진입점은 일반 웹의 로그인·분석 초기화 없이 MD 웹뷰를 띄운다.
- MD 제목은 iOS가 고정 표시한다. 웹은 `ready`와 예매 링크 이벤트를 유지하며, 예매 메시지는 `kind`와 `url`을 보낸다. 셋리스트의 동적 제목 브리지는 유지한다.

## 검증 결과

| 방법·명령 | 기대 신호 | 실제 결과 |
|-----------|-----------|-----------|
| `npx --no-install vitest run --config vitest.unit.config.ts` | MD 경로 파싱, 예매 메시지와 셋리스트 브리지 동작을 확인한다. | 3개 파일에서 14개 통과 |
| `npm run build` | TypeScript와 Vite 빌드가 통과하고 MD HTML 산출물이 생성된다. | 통과 |
| Vite 로컬 라우팅 및 Vercel 설정 검사 | MD 웹뷰만 별도 HTML로 연결한다. 일반 웹과 셋리스트 웹뷰는 기존 진입점을 사용한다. | 통과 |
| 로컬 Chrome과 모의 API·브리지 | 제거한 주소는 404로 표시되며 일반 상세 페이지와 MD·셋리스트 웹뷰가 열린다. | 경로와 화면을 확인했다. 최종 MD 메시지 형식은 단위 테스트로 확인했다. |

## 교훈·규칙 반영

웹뷰 진입 주소와 실제 HTML 파일명을 따로 관리할 수 있어 앱 주소를 유지한 채 MD 전용 파일로 정리했다.

## 미해결·후속 사항

실제 Vercel 프리뷰와 iOS 앱에서 MD·셋리스트 웹뷰를 열고 닫는 통합 확인이 남았다.

## 추가 기록

이 이슈의 후속 작업은 여기에 추가한다.

## 참조

- [웹 #444](https://github.com/mediunn/Livith-Web/issues/444) · [iOS #362](https://github.com/mediunn/Livith-iOS/issues/362)
- 원본 계획은 `docs/plans/444-remove-concert-detail-webview.md`에서 통합했다.
