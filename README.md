# Anbu

Anbu는 가족, 친구, 지인과의 관계를 기록하고 안부를 놓치지 않도록 돕는 개인 관계 관리 애플리케이션입니다.

고객 영업을 위한 CRM이 아니라, 내 삶의 사람들과 어떤 관계를 이어가고 있는지 기억하고 돌아보기 위한 도구를 지향합니다.

## 목표

- 가족과 지인의 기본 정보, 관계 맥락, 중요한 기억을 한곳에 기록합니다.
- 마지막 연락, 만남, 대화 내용을 바탕으로 안부를 챙길 타이밍을 놓치지 않게 돕습니다.
- 생일, 기념일, 약속, 관심사처럼 관계를 이어가는 데 필요한 단서를 관리합니다.
- 단순 연락처 목록을 넘어, 사람과의 관계 흐름을 회고하고 더 따뜻하게 이어갈 수 있는 경험을 만듭니다.

## 주요 활용 방향

- 가족, 친구, 동료, 지인별 관계 기록 관리
- 최근 연락 및 만남 이력 관리
- 안부 확인이 필요한 사람 추천
- 생일, 기념일, 약속, 중요한 이벤트 관리
- 대화 주제, 선호, 관심사, 가족 구성 등 관계 맥락 기록
- 개인적인 관계 회고와 관계 유지 계획 수립

## 핵심 아이디어

Anbu는 판매나 고객 전환을 관리하는 CRM이 아닙니다.

연락처에 저장된 이름만으로는 기억하기 어려운 사람과의 맥락을 기록하고, 시간이 지나도 중요한 관계를 자연스럽게 이어갈 수 있도록 돕는 개인용 관계 관리 시스템입니다.

## PoC 방향

초기 버전은 빠른 검증과 이후 확장을 모두 고려해 구성합니다.

- pnpm 기반 monorepo로 시작합니다.
- 첫 번째 앱은 `apps/web`의 Next.js 애플리케이션으로 구현합니다.
- 서버 측 비즈니스 로직은 `packages/core`에 두고, 프레임워크와 인프라에 의존하지 않게 유지합니다.
- 헥사고날 아키텍처를 사용해 core에는 port를 두고, 실제 저장소와 인증 구현은 adapter package로 분리합니다.
- 로컬 PoC 개발은 SQLite와 mock authentication으로 시작합니다.
- 초기 서비스 배포는 Firebase Authentication과 Firebase Storage를 사용합니다.
- UI는 Tailwind CSS와 shadcn/ui를 사용합니다.
- 이후 React SPA + backend, React Native + shared backend 구조로 확장할 수 있게 비즈니스 로직을 분리합니다.

## 아키텍처 원칙

가장 중요한 원칙은 의존성 방향입니다.

```txt
apps/*
  -> packages/core
  -> packages/<adapter>

packages/<adapter>
  -> packages/core

packages/core
  -> no app framework, no HTTP framework, no Firebase, no database SDK, no React
```

비즈니스 규칙은 React component, Next.js route handler, Firebase SDK 코드, database adapter 내부에 직접 두지 않습니다.

## 예상 Monorepo 구조

```txt
apps/
  web/
    app/
    components/
    components/ui/
    lib/
    components.json
    package.json
    postcss.config.mjs
    next.config.ts

packages/
  core/
    src/domain/
    src/application/ports/
    src/application/use-cases/
    package.json

  sqlite/
    src/
    package.json

  firebase-storage/
    src/
    package.json

  # Later, when needed:
  api-contracts/
  firebase-auth/
  postgres/

package.json
pnpm-workspace.yaml
tsconfig.base.json
.env.example
.gitignore
README.md
PLAN.md
ARCHITECTURE.md
```

## Package Responsibilities

### `apps/web`

`apps/web`은 초기 제품을 전달하는 Next.js 앱입니다.

역할:

- 앱 UI를 렌더링합니다.
- Tailwind CSS와 shadcn/ui로 화면을 구성합니다.
- 브라우저 인증 상태를 관리합니다.
- route handler로 HTTP 요청과 응답을 처리합니다.
- use case와 concrete adapter를 조립합니다.

담당하지 않는 것:

- 관계 관리 비즈니스 규칙
- 도메인 정규화
- 저장소 구현 세부사항
- 장기 API contract 소유

### `packages/core`

`packages/core`는 Anbu의 핵심 비즈니스 동작을 소유합니다.

역할:

- 사람, 관계, 연락 기록, 이벤트 같은 domain model 정의
- domain validation과 normalization
- application use case 구현
- 외부 기능에 대한 port interface 정의
- 앱 전반에서 사용할 plain TypeScript type 제공

규칙:

- Next.js를 import하지 않습니다.
- React를 import하지 않습니다.
- Firebase SDK를 import하지 않습니다.
- database SDK를 import하지 않습니다.
- HTTP request 또는 response type을 import하지 않습니다.
- environment variable을 직접 읽지 않습니다.
- filesystem 또는 network access를 직접 수행하지 않습니다.

예상 구조:

```txt
packages/core/src/
  domain/
    person.ts
    relationship.ts
    contact-log.ts
    reminder.ts
  application/
    ports/
      person-repository.ts
      contact-log-repository.ts
      auth-token-verifier.ts
    use-cases/
      create-person.ts
      update-person.ts
      record-contact.ts
      list-people.ts
      list-due-check-ins.ts
  index.ts
```

### Adapter Packages

adapter package는 `packages/core`의 port를 구현합니다.

초기 adapter:

- `packages/sqlite`: 로컬 개발용 persistence adapter
- `packages/firebase-storage`: Firebase Storage persistence adapter와 Firebase token verifier

규칙:

- adapter package는 infrastructure SDK를 import할 수 있습니다.
- adapter package는 필요할 경우 environment variable을 읽을 수 있습니다.
- adapter package는 `packages/core`에 의존합니다.
- `packages/core`는 adapter package에 의존하지 않습니다.
- SDK 객체를 직접 노출하기보다 좁은 interface를 구현합니다.

## 초기 기능 범위

- Google sign-in
- mock username sign-in for local PoC
- 사람 등록
  - 이름
  - 관계 분류
  - 연락처 또는 식별 정보
  - 메모
  - 태그
- 관계 맥락 기록
  - 가족, 친구, 동료, 지인 등 관계 유형
  - 알게 된 경위
  - 관심사
  - 중요한 메모
- 연락 및 만남 기록
  - 날짜
  - 방식: 만남, 전화, 메시지, 이메일 등
  - 내용 요약
  - 다음에 챙길 일
- 최근 사람 목록 조회
- 안부가 필요한 사람 목록 조회
- 사용자별 데이터 분리 저장

## 초기 데이터 모델 초안

### Person

- `id`
- `userId`
- `name`
- `relationshipType`
- `contactMethods`
- `tags`
- `notes`
- `importantDates`
- `createdAt`
- `updatedAt`

### ContactLog

- `id`
- `userId`
- `personId`
- `contactedAt`
- `channel`
- `summary`
- `nextAction`
- `createdAt`

### CheckInReminder

- `id`
- `userId`
- `personId`
- `dueDate`
- `reason`
- `status`
- `createdAt`
- `updatedAt`

## Local PoC Environment

로컬 개발은 Firebase 설정 없이도 실행할 수 있어야 합니다.

```txt
AUTH_MODE=mock
NEXT_PUBLIC_AUTH_MODE=mock
PERSON_REPOSITORY=sqlite
SQLITE_DATABASE_PATH=data/anbu.local.db
```

## Initial Service Environment

초기 서비스 배포는 Firebase 기반으로 진행합니다.

```txt
AUTH_MODE=firebase
NEXT_PUBLIC_AUTH_MODE=firebase
PERSON_REPOSITORY=firebase-storage
```

Firebase Storage에는 사용자별 JSON record를 저장하는 방식으로 시작합니다. 이후 검색, 정렬, 통계, 관계 그래프 기능이 커지면 RDB adapter로 전환할 수 있게 repository port를 먼저 분리합니다.

## Later Changes Expected

- Firebase Storage persistence를 PostgreSQL 같은 RDB adapter로 교체합니다.
- Next.js route handler를 dedicated backend service로 분리합니다.
- React Native 앱을 추가해 `packages/core`의 비즈니스 로직과 backend API를 재사용합니다.
- 관계 그래프, 주기적 안부 추천, 대화 주제 추천, 기념일 알림 기능을 확장합니다.

## Project Identifier

- Korean name: 안부
- English name: Anbu
- Identifier: `anbu`
