# 내 반려식물·이끼 성향 찾기

앱인토스(비게임) 미니앱이에요. 여덟 문항을 고르면 나와 닮은 반려식물·이끼 성향 네 가지 중 하나를 결과 카드로 보여 줍니다.
시작 화면·로그인·로딩 화면 없이 1번 문항부터 바로 시작하고, 계산은 전부 기기 안에서 끝납니다.

- 앱 이름(콘솔 표기): 내 반려식물·이끼 성향 찾기
- appName(고유 키): `moss-type`
- 카테고리: 비게임 · 생활/취미
- 서버 없음, 개인정보 수집 없음, 외부 링크 0건

## 만든 구조

```
apps-in-toss.config.ts     앱인토스 설정 (appName·webView·webBundleDir)
index.html                 미니앱 진입 HTML
vite.config.ts             Vite + React 설정
vitest.config.ts           점수 규칙 테스트 설정
tsconfig.json              app/node 프로젝트 레퍼런스
tsconfig.app.json          src 타입 검사 (strict)
tsconfig.node.json         vite.config 타입 검사
src/
  main.tsx                 React 진입점
  App.tsx                  화면 상태(문항 진행·결과)와 하단 광고 자리
  index.css                토스 UI 토큰만 사용한 스타일
  types.ts                 데이터 타입
  data/questions.json      8문항·선택지·점수표
  data/results.json        4개 유형 카드 문구
  utils/scoring.ts         점수·결과 계산 순수 함수, 복사 텍스트 생성
  utils/scoring.test.ts    전수 조합 테스트 (Vitest)
  utils/storage.ts         진행 상태·최근 결과 localStorage 저장
  utils/clipboard.ts       navigator.clipboard 복사 (실패 시 안내)
  components/QuestionScreen.tsx
  components/ResultScreen.tsx
tools/verify.py            데이터·점수 전수 검증 + 외부 링크 0건 검사 (Python)
.github/workflows/build-ait.yml   푸시하면 .ait 자동 생성·Artifact 업로드
CONSOLE_GUIDE.md           콘솔 등록용 문구와 제출 전 점검표
VERIFICATION.md            검증 실행 결과
```

## 실행

Node.js 24 이상이 필요해요. (앱인토스 공식 스캐폴드 `create-ait-app` 기준)

```bash
npm install
npm run dev        # 로컬 개발 서버
npm test           # 점수 규칙 전수 테스트
npm run typecheck  # 타입 검사
npm run build      # 타입 검사 + vite build + ait build → ./moss-type.ait
npm run verify     # 데이터·링크 검증 (Python 3, Node 불필요)
```

`ait build` 는 `dist` 폴더가 있어야 동작해서 `npm run build` 안에서 `vite build` 뒤에 이어서 실행합니다.
번들은 프로젝트 루트에 `moss-type.ait` 로 만들어지고, 그 파일을 콘솔에 올리면 QR 테스트가 열립니다.

## 로컬 브라우저에서 SDK 없이 보기

`npm install -D @apps-in-toss/devtools` 후 `vite.config.ts` 의 plugins 맨 앞에
`aitDevtools.vite()` (`@apps-in-toss/devtools/unplugin` 기본 내보내기)를 넣으면
우측 하단 AIT 패널에서 토스 앱 없이 화면을 확인할 수 있어요.
이 앱은 SDK API를 쓰지 않으므로 devtools 없이도 `npm run dev` 만으로 화면과 점수 로직이 그대로 동작합니다.

## 화면 규칙 (심사 기준)

- 시작 화면·로그인·온보딩 없음 → 1번 문항이 첫 화면
- 한 화면에 한 문항, 선택지 2~4개, 높이 52px 이상 카드 버튼
- 문항 전환 100ms (150ms 이내), 배경색·그라데이션 애니메이션 없음
- 진행 표시는 `3 / 8` 텍스트와 얇은 바 하나뿐
- 자체 헤더·로고·커스텀 뒤로가기 바 없음(상단은 토스 기본 내비게이션 바만), 앞 문항 이동은 선택지 아래 보조 텍스트 링크 `앞 문항 다시 고르기` 하나뿐
- 8문항 완료 → 로딩 없이 바로 결과 카드
- 결과 카드: 유형 이름 + 한 줄 요약 / 잘 맞는 것 3개 + 이런 편이에요 2개 / `결과 복사하기` · `다시 하기`
- 복사는 `navigator.clipboard.writeText` 로 실제 동작하고 텍스트만 복사 (공유 링크 생성 없음)
- 하단에 높이 60px 광고 자리(`#ad-slot`)를 항상 비워 두고, 그 아래/위 어느 쪽도 내용이 가리지 않음
- 맨 아래 `이 결과는 재미로 보는 참고용입니다` 한 줄 고정
- 외부 링크·웹폰트·외부 이미지·CDN 0건, 기기 기본 폰트만 사용

## 진행 상태 저장

- 답할 때마다 `moss-type/progress/v1` 에 진행 상태를 저장해요.
- 새로고침하거나 10분 안에 다시 열면 보던 문항부터 이어서 볼 수 있어요.
- 끝까지 답한 기록이 있으면 다음 실행은 1번 문항부터 새로 시작해요(첫 화면은 항상 1번 문항).
- 결과는 `moss-type/result/v1` 에 최근 값으로 남겨요. 서버로 보내는 값은 없습니다.

## 콘솔 등록 순서

1. 콘솔 비즈니스 로그인 → 워크스페이스가 승인 상태인지 확인
2. 앱 정보 입력: 이름 `내 반려식물·이끼 성향 찾기`, appName `moss-type`, 카테고리 비게임·생활/취미, 아이콘 1장, 스크린샷 3장
3. `moss-type.ait` 업로드 후 QR 테스트 한 번 열어 보기
4. 심사 요청 → 승인 뒤 광고 그룹 연결·재빌드

문구는 `CONSOLE_GUIDE.md` 에 그대로 붙여 넣을 수 있게 정리해 두었어요.
