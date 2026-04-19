# Architecture And Development Guide

This document describes the architecture used by Anbu and the development approach for the PoC.

## Executive Summary

Use a pnpm monorepo with:

- A Next.js app as the first delivery app.
- Framework-independent business logic in `packages/core`.
- Hexagonal architecture for server-side business behavior.
- Ports in core, adapters in separate packages.
- SQLite and mock authentication for local PoC development.
- Firebase Authentication and Firebase Storage for initial service deployment.
- Tailwind CSS and shadcn/ui for UI implementation.
- A migration path toward React SPA + backend and React Native + shared backend.

The most important rule is dependency direction:

```txt
apps/*
  -> packages/core
  -> packages/<adapter>

packages/<adapter>
  -> packages/core

packages/core
  -> no app framework, no HTTP framework, no Firebase, no database SDK, no React
```

## Why This Architecture

This setup is optimized for an early product that needs to move quickly without putting business rules into UI, HTTP handlers, Firebase SDK code, or database code.

It allows:

- Fast PoC work with Next.js route handlers.
- Local development without cloud credentials.
- Early service launch with Firebase.
- Later migration to a dedicated backend.
- Later replacement of Firebase Storage with an RDB.
- Reuse of business logic across web, mobile, backend, tests, and background jobs.

## Current Anbu Decisions

Anbu is a personal relationship management product for remembering relationship context and check-in timing.

Current decisions:

- Monorepo package manager: pnpm.
- First app: `apps/web`, built with Next.js.
- UI system: Tailwind CSS and shadcn/ui.
- Domain package: `packages/core`.
- Local persistence adapter: `packages/sqlite`.
- Initial service persistence adapter: `packages/firebase-storage`.
- Local auth: mock username authentication.
- Initial service auth: Firebase Authentication with Google provider.

Local PoC development uses:

```txt
AUTH_MODE=mock
NEXT_PUBLIC_AUTH_MODE=mock
PERSON_REPOSITORY=sqlite
SQLITE_DATABASE_PATH=data/anbu.local.db
```

Initial service deployment is expected to use:

```txt
AUTH_MODE=firebase
NEXT_PUBLIC_AUTH_MODE=firebase
PERSON_REPOSITORY=firebase-storage
```

## Monorepo Layout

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
```

## Package Responsibilities

### `apps/web`

`apps/web` is the current delivery app. In the first version, it contains both the UI and the HTTP boundary through Next.js route handlers.

Responsibilities:

- Render the app UI.
- Build screens with Tailwind CSS and shadcn/ui.
- Handle browser auth state.
- Send auth credentials to route handlers.
- Parse HTTP requests and return HTTP responses.
- Compose use cases with concrete adapters.

Not responsible for:

- Relationship management business rules.
- Domain normalization.
- Persistence implementation details.
- Long-term API contract ownership.

### `packages/core`

`packages/core` owns business behavior.

Responsibilities:

- Domain models for people, contact logs, and check-in reminders.
- Domain validation and normalization.
- Application use cases.
- Port interfaces for external capabilities.
- Plain TypeScript types that represent application-level concepts.

Rules:

- Do not import Next.js.
- Do not import React.
- Do not import Firebase SDKs.
- Do not import database SDKs.
- Do not import HTTP request or response types.
- Do not read environment variables.
- Do not perform filesystem or network access.

### Adapter Packages

Adapter packages implement ports from `packages/core`.

Current adapters:

- `packages/sqlite`: local development persistence adapter.
- `packages/firebase-storage`: Firebase Storage persistence adapter and Firebase token verifier.

Adapter package rules:

- Adapter packages may import infrastructure SDKs.
- Adapter packages may read environment variables if needed.
- Adapter packages depend on `packages/core`.
- `packages/core` must never depend on adapter packages.
- Adapter packages should implement narrow interfaces rather than expose SDK objects.
