# [GitHub #428] 콘서트·MD 상세 웹뷰 및 네이티브 브리지 구현 계획

## 배경
- 이슈: https://github.com/mediunn/Livith-Web/issues/428
- 연계 iOS: https://github.com/mediunn/Livith-iOS/issues/322
- 기준: `feat/webview` / `25c98118a5458f534a8d0649bd4d50486c684a03`.
- 작업 브랜치: `feat/#428-concert-detail-webview`. 원격 기준과 로컬 기준이 같은 상태에서 생성했다.
- 현재 콘서트 상세는 userState·localStorage 토큰·웹 모달에 의존한다. 기존 셋리스트에는 네이티브 제목/이동/분석 이벤트 연동이 있으나 인증 API 요청·응답은 없다.

## 목표
- 기존 셋리스트 상세와 같은 방식으로 기존 웹 콘서트 상세와 MD 상세를 iOS Debug 웹뷰 안에 표시한다. 콘서트 상세의 포스터, 탭, 탭별 본문은 일반 웹에서 쓰는 컴포넌트를 공유한다.
- 일반 웹과 기존 셋리스트 진입을 유지하고 양 저장소의 통합 검증이 가능한 계약과 구현 순서를 고정한다.

## 권한·범위
- 공연·아티스트·일정·필수 정보·MD·셋리스트 공개 조회는 웹뷰가 쿠키와 토큰 없이 직접 요청한다. 토큰이 필요한 관심 공연과 댓글 요청은 iOS의 기존 인증 계층에서 실행하고 웹뷰에는 결과만 전달한다.
- 댓글 목록은 웹, 입력창은 네이티브이며 키보드 상단에 붙는다. 모달·바텀시트·토스트·스낵바는 앱 담당.
- MD와 기존 셋리스트는 네이티브 push로 이동하고 부모 상세의 탭·스크롤을 보존한다.
- 초기 탭/섹션, 예매 복귀 안내, 기존 앱 외부 링크 방식, 이벤트 의미를 유지한다.
- 이번 범위 밖: Android 연결, Release 전환, 새 의존성, 전역 로그인/axios 구조 개편, 기존 셋리스트 계약 교체.
- Vite 개발 서버의 `/app/concert/:concertId`는 앱 전용 진입점이다. 첫 연결에 사용한 임시 본문을 일반 웹과 공유하는 콘서트 상세 UI로 교체하고, 기존 공개 조회와 초기 탭·섹션 연결을 재사용한다.
- 이 진입점은 일반 웹의 로그인 초기화·분석 스크립트를 사용하지 않는다. 네이티브 `ready`가 성공해야 공개 GET을 시도하며 쿠키·토큰은 넘기지 않는다. 관심·댓글·MD 이동·분석은 후속 작업이다.

## 작업 항목
- [ ] 1. 아래 공동 계약을 iOS 계획과 대조하고 실제 데이터 타입·시간 예산을 확정한다.
  - ready 응답 이전에는 인증 쿼리를 시작하지 않는다. 실패를 일반 웹으로 오인해 토큰 조회/직접 호출로 fallback하지 않는다.
- [ ] 2. concertBridge 호출·응답 검사·이벤트 구독을 구현하고 테스트한다.
  - WebKit 반환 Promise를 사용하며 status:error/cancelled를 React Query가 성공 데이터로 취급하지 않도록 변환한다.
  - 순수 API 시간 제한, 화면 해제, 늦은 응답, 오류·취소·BUSY를 검증한다.
- [ ] 3. 앱 전용 콘서트/MD 경로를 기존 페이지와 연결한다.
  - ready로 초기 상태를 받고 제목은 네이티브 바에 전달한다. 웹 탭은 앱 웹뷰의 상단에 고정하며, 하단 여백은 네이티브 입력창과 중복되지 않게 한다.
  - 같은 공연을 두 진입점에서 열어 포스터, 탭, 아티스트·공연 정보·MD·셋리스트 본문의 구조와 스타일이 같은지 확인한다. 앱 연동이 대기 중인 조작에는 앱 진입점에서 웹 로그인·직접 이동을 실행하지 않는다.
  - InitializeAuthWrapper 등 앱 시작 인증 초기화가 웹뷰에서 토큰 갱신/로그인 안내를 유발하는지도 점검하고 앱 모드에만 제한한다.
- [ ] 4. 관심 조회/추가/해제와 댓글 조회를 앱 모드에서 브리지로 연결한다.
  - 일반 웹 API 경로는 유지한다. 조회 결과 형태를 기존 React Query 페이지네이션과 맞추고 웹/앱 쿼리 캐시가 섞이지 않게 한다.
  - 변경 요청 자동 재시도 금지, pending 중 중복 클릭 방지, 성공 후 상태·관련 쿼리 갱신.
- [ ] 5. 웹뷰 댓글 UI에서 웹 입력창·로그인 안내·삭제/신고 모달을 숨긴다.
  - tab 변경을 앱에 전달하고 isMine으로 버튼을 선택한다. 삭제/신고는 앱 확인·API 결과에 따라 재조회한다.
  - commentCreated와 resume 구독은 ready 전에 등록하고 해당 concertId만 반영한다.
- [ ] 6. MD/셋리스트·예매/제보 링크·팝업·분석 이벤트를 네이티브 이벤트로 연결한다.
  - window.open과 location.href를 사용하는 관련 진입을 모두 확인한다.
  - 앱 모드의 수동 Amplitude 호출을 네이티브로 바꾸고 초기 SDK/autocapture가 같은 화면에서 중복 수집하는지도 검증한다. 일반 웹 설정은 유지한다.
- [ ] 7. 관련 단위 검증·웹 빌드 후 iOS Debug에서 통합 검증한다.
  - 키보드·부모 화면 보존·오류·팝업 취소·느린 응답 및 일반 웹 회귀를 확인한다.

## 영향 범위
- `src/shared/lib/webview/concertBridge.ts`와 관련 테스트, `src/shared/types/webview.d.ts`.
- `src/app/App.tsx` 및 앱 시작 인증 초기화의 앱 모드 처리.
- `src/pages/ConcertInsidePage.tsx`, `src/pages/MdPage.tsx`.
- `src/entities/concert/ui/{DetailInfo,ConcertInfoTab,ConcertTabPanel,SetlistTabPanel,MdInfo,MdCard}.tsx`, `src/widgets/MdList.tsx`.
- 댓글 목록/댓글 버튼·입력 UI, interest/concert의 관련 API 함수·React Query hooks. 일반 웹 분기는 유지한다.

## 기술 결정
| 결정 사항 | 선택지 | 결정 | 근거 |
|---|---|---|---|
| API 왕복 | 직접 requestId / WebKit reply | WebKit reply | 확정된 iOS 범위, 대기 요청 사전 불필요 |
| 앱 지원 판별 | 로그인 상태 / handler 지원 | handler 지원 | 웹 로그인 상태와 앱 로그인 전제를 분리 |
| 화면 재사용 | 새 UI / 기존 페이지 | 기존 페이지 + 앱 진입 경로 | 일반 웹 회귀 최소화 |
| 댓글 갱신 | 직접 배열 삽입 / 재조회 | 성공 이벤트 후 재조회 | 커서·개수 일관성 |
| Android | 선행 추상화 / 후속 추가 | 후속 추가 | 구현 여부 미정 |

### 두 저장소가 함께 검토할 브리지 계약안
아래 채널·필드 이름은 이번 계획의 구체안이다. 합의한 동작은 유지하며 구현 전에 양쪽 계획을 함께 확인한다.

- 응답 지원 채널: `concertBridge` (`WKScriptMessageHandlerWithReply`).
- 응답 없는 웹 → 앱 채널: `concertEvents` (`WKScriptMessageHandler`).
- 앱 → 웹 알림: `window.dispatchEvent(new CustomEvent("livith:concert", { detail: { event, payload } }))`.
- 요청: `{ action, payload }`. 별도 requestId나 대기 요청 사전은 만들지 않는다.
- 응답: `{ status: "success", data? }` / `{ status: "error", error: { code } }` / `{ status: "cancelled" }`.
- 웹의 네이티브 호출과 이벤트 구독은 `src/shared/lib/webview/concertBridge.ts` 한곳에 둔다. UI에서 WebKit을 직접 호출하지 않는다.
- 숫자 ID는 양의 안전한 정수, 제목은 기존 셋리스트 기준 최대 500자, 커서는 null 또는 정해진 두 필드만 허용한다.
- 기능 지원 핸들러가 있는 앱에서만 웹뷰 동작을 적용한다. 일반 웹과 기존 셋리스트 핸들러는 그대로 유지한다.

| 방향 / 작업 | 입력 | 성공 데이터 / 효과 |
|---|---|---|
| 요청 `ready` | 빈 객체 | `{ concertId, initialTab, initialSection, apiTimeoutMs }`; 이벤트 구독 후 호출 |
| 요청 `getInterest` | `{ concertId }` | `{ isInterested: boolean }` |
| 요청 `addInterest` / `removeInterest` | `{ concertId }` | 개별 POST/DELETE 완료 후 `{ isInterested }` |
| 요청 `getComments` | `{ concertId, cursor: { createdAt, id } \| null, size }` | `{ data: Comment[], cursor: Cursor \| null, totalCount }`; 기본 size 15 |
| 요청 `deleteComment` | `{ concertId, commentId }` | 네이티브 확인 → API 실행 → 성공; 확인 취소는 cancelled |
| 요청 `reportComment` | `{ concertId, commentId }` | 네이티브 사유 입력 → API 실행 → 성공; 취소는 cancelled |
| 이벤트 `setHeader` | `{ title }` | 네이티브 제목 갱신 |
| 이벤트 `selectTab` | `{ tab }` | community일 때만 네이티브 입력창 표시 |
| 이벤트 `openMD` | `{ concertId }` | MD 웹뷰 push |
| 이벤트 `openSetlist` | `{ concertId, setlistId }` | 기존 셋리스트 웹뷰 push |
| 이벤트 `openExternal` | `{ kind: "ticket" \| "report", url }` | 검증 후 기존 외부 링크 처리 |
| 이벤트 `track` | `{ name, properties? }` | 허용된 기존 Amplitude 태그로 매핑 |
| 이벤트 `showNotice` | `{ code }` | 웹 로컬 오류 안내 등 허용된 코드만 기존 네이티브 토스트로 표시 |
| 앱 알림 `commentCreated` | `{ concertId }` | 웹 댓글 쿼리 무효화·재조회 |
| 앱 알림 `resume` | `{ concertId }` | 자식 화면 복귀/전면 복귀 시 관심·댓글 상태 재확인 |

`Comment`는 `{ id, nickname, content, createdAt, isMine }`을 기본으로 한다. createdAt은 ISO 8601 문자열, cursor의 createdAt은 서버 원문 문자열을 그대로 보존한다. 사용자 ID·토큰을 추가 전달하지 않는다. 댓글 작성은 웹 요청 작업으로 만들지 않고 네이티브 입력창에서 수행한다.

`initialTab`은 `artistDetail | concertInfo | setlist | community`, `initialSection`은 `schedule | concertInfo | merchandise | null`로 기존 iOS 의미를 유지한다. 앱 전용 경로는 기존 `/app/setlist` 패턴을 따라 `/app/concert/:concertId`, `/app/md/:concertId`를 추가하고 기존 페이지를 재사용한다. 초기 상태는 URL 토큰이나 React Router location.state 대신 ready 응답으로 전달한다.

### 오류·대기·수명
- 오류 코드: `NETWORK_ERROR`, `UNAUTHORIZED`, `INVALID_REQUEST`, `SERVER_ERROR`, `UNKNOWN_ERROR`, `TIMEOUT`, `BUSY`. 권한 거부와 인증 만료는 구분하고 오류 원문은 웹에 노출하지 않는다.
- 기존 CommentErrorMapper는 timeout을 noConnection, unauthorized/forbidden을 forbidden으로 합친다. 기존 인증 계층의 만료 처리와 도메인 오류가 제공하는 정보 범위에서 매핑한다. 구분할 수 없는 오류를 임의로 UNAUTHORIZED로 처리하지 않고, 정확한 분리에 계약 변경이 필요하면 확인한다.
- 네트워크는 현재 URLSession 기본 설정을 사용하며 명시적인 timeoutInterval 재정의는 확인되지 않았다. 구현 첫 단계에서 유효 요청 시간과 인증 갱신을 포함한 대기 예산을 확인해 apiTimeoutMs로 전달한다. 이번 계획에서 임의의 30초 상수를 확정하지 않는다.
- 순수 API 요청만 웹 대기 제한을 둔다. 삭제/신고는 팝업 대기를 포함하므로 전체 Promise에 같은 타이머를 걸지 않는다. 사용자 확정 이후 앱의 API 제한 시간을 적용하며 종료/취소 시 응답을 정리한다.
- 팝업은 한 번에 하나만 표시하고 중복 요청은 BUSY로 종료한다. 대기 중 버튼 비활성화, reply는 호출당 한 번만 완료한다.
- 변경 요청은 자동 재시도하지 않는다. timeout 후 상태 조회 실패 시 성공으로 추정하거나 반대 변경을 즉시 허용하지 않는다. 실제 진행 중인 변경이 끝날 때까지 앱의 중복 실행 방지도 유지한다.
- 타임아웃 뒤의 늦은 결과는 웹의 해당 대기 상태를 덮어쓰지 않는다. 화면 세션별 활성 여부와 해제 처리를 사용하고 별도 requestId를 도입하지 않는다.
- API 실패 토스트는 앱이 한 번만 표시한다. cancelled는 오류 안내를 하지 않는다. 웹은 본문 오류·재시도를 담당하고 로컬 브리지 오류 안내만 showNotice로 요청한다.
- 종료 시 Task 취소·핸들러/리스너 해제·미완료 reply 정리. 자식 화면 push는 웹뷰 폐기가 아니므로 부모 웹뷰와 스크롤을 보존하고, pop/최종 종료와 구분한다.

## 주의 사항
- 브리지 지원이 사라지거나 ready가 실패해도 웹 인증 API로 재시도하지 않는다.
- 웹 상태 무효화가 SwiftUI의 부모 WKWebView 재생성으로 이어지지 않도록 iOS와 확인한다.
- 웹 MD 페이지는 현재 ticketUrl이 없으면 null을 반환한다. 전환 중 임의로 기존 표시 정책을 바꾸지 않고 로딩/오류와 무데이터 상태를 구분한다.
- 늦은 응답 이후 mutation 잠금을 무조건 풀어 중복 변경을 유발하지 않는다.
- 테스트 설정은 이미 `vitest.unit.config.ts`가 있으므로 Storybook 브라우저 테스트 설정과 분리해 사용한다.

## 첫 로컬 연결의 검증

- 공개 GET의 쿠키·토큰 미전송과 인증 오류 재시도 금지, 공연 ID·탭·섹션 검증 및 브리지 부재 처리: Vitest 12건 통과(기존 셋리스트 6건 포함).
- 로컬 HTTP에서 `/app/concert/102`와 `/concert/102`가 각각 별도 앱 HTML과 기존 웹 HTML을 반환하는 것을 확인했다. 앱 HTML에는 웹 분석 스크립트가 없다. TypeScript 및 일반 웹 빌드 통과.
- 실제 로그인 상태의 iOS 앱 화면에서 스크롤과 표시를 연결하는 통합 검증은 아직 하지 않았다.

## 기존 콘서트 상세 UI 연결 검증

- `npm run build`와 `vitest run --config vitest.unit.config.ts`가 통과했다. 단위 테스트는 12건을 실행했다.
- Chrome의 390px 화면에서 같은 테스트 공연으로 일반 웹과 앱 진입점을 열어 아티스트·공연 일정·필수 정보·MD·셋리스트 표시를 확인했다. 앱 브리지 응답은 테스트 값으로 대체했다. 앱 진입점의 요청은 공개 조회로만 구성됐고 쿠키와 인증 헤더는 전송되지 않았다.
- 사용자가 iOS 시뮬레이터에서 뒤로 가기, 상단 탭 고정, 제목, 초기 탭·섹션을 확인했다.

## 댓글 조회 연결

- 소통·댓글 탭에서 iOS 브리지로 한 페이지씩 조회한다. 기존 댓글 카드와 목록을 사용하고 댓글 총수, 빈 목록, 조회 실패와 재시도를 표시한다.
- 추가 페이지 요청에는 이전 응답의 커서를 원문 그대로 사용한다.
- Vitest 15건과 웹 빌드가 통과했다. 모바일 크기의 Chrome에서 테스트 브리지로 첫 페이지와 추가 페이지, 각 페이지의 실패 후 재시도, 빈 목록, 일반 웹 댓글 목록을 확인했다.

## 댓글 삭제·신고 연결

- `isMine`에 따라 기존 댓글 카드에 삭제 또는 신고 버튼을 표시한다. 버튼은 공연 ID와 댓글 ID를 iOS에 전달한다.
- iOS 확인과 API 요청이 성공하면 댓글 목록을 다시 조회한다. 취소 시 목록을 유지하고, 요청 대기 중에는 버튼과 추가 페이지 요청을 잠근다.
- Vitest 17건과 웹 빌드가 통과했다. Chrome 테스트 브리지로 두 버튼의 종류, 응답 대기 중 중복 방지, 취소·실패 시 목록 유지와 성공 시 재조회를 확인했다.
- [ ] 후속 QA에서 로그인한 iOS WebView로 실제 서버의 댓글 조회·페이지네이션, 삭제·신고 처리 결과와 목록 갱신을 확인한다.

## 댓글 입력창과 작성 연결

- 앱 전용 진입점은 선택 탭을 iOS에 알린다. 댓글 작성 성공 이벤트를 현재 공연에서 받으면 진행 중인 목록 조회를 마친 뒤 댓글과 총수를 다시 불러온다.
- 일반 웹의 댓글 작성은 기존 입력창과 웹 API를 사용한다. 실제 서버에서 작성하고 WebView 목록에 반영되는지는 후속 QA에서 확인한다.
- Vitest 19건과 웹 빌드가 통과했다. Chrome 테스트 브리지로 탭 변경 알림과 작성 성공 이벤트를 받았을 때 진행 중인 조회 이후 새 댓글과 총수가 표시되는 것을 확인했다.

## 검증 방법
- [ ] 명령: `npx vitest run --config vitest.unit.config.ts src/shared/lib/webview/concertBridge.test.ts src/shared/lib/webview/setlistBridge.test.ts`
- [ ] 기대 신호: 요청/응답·동시 완료 순서·오류·취소·timeout·늦은 응답·리스너 정리 및 셋리스트 보호 테스트 통과.
- [ ] 실제 결과: 미실행. 계획 작성 단계이며 새 브리지 테스트는 구현 시 추가한다.
- [ ] 명령: `npm run build`
- [ ] 기대 신호: TypeScript 검사와 Vite 빌드 통과.
- [ ] 실제 결과: 미실행.
- [ ] 수동: 일반 웹 로그인/비로그인, iOS Debug 홈·검색·초기 탭/섹션·MD·셋리스트 복귀, 댓글 첫/추가 페이지·등록·삭제·신고·취소, 관심 변경, 네트워크 실패, 키보드/안전 영역, 이벤트 중복을 확인한다.
- [ ] 실제 결과: 미실행. 실기기 UI 결과와 빌드/단위 검증을 구분해 기록한다.

## 컴파운딩 (아카이브 전)
- [ ] 교훈 분류 완료
- rules 반영: 구현 후 판단.
- 분리 확인 제안: 보안·아키텍처에 새 일반 규칙이 필요할 때만 별도 제안.
- archive만 유지: 작업별 계약·검증 결과·환경 제약.
- 반영 없음 / 사유: 계획 작성 단계.

## 검토 상태
- 기존 웹 UI 재사용과 공개·인증 요청의 처리 경계를 확인했다. 첫 수정은 콘서트 상세의 공용 UI를 앱 진입점에 연결한다.
- 인증 브리지의 세부 계약과 timeout은 인증 연동 단계에서 확인한다.
