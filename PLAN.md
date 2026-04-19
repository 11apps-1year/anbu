# Anbu PoC Plan

## Product Goal

Anbu helps people keep track of meaningful personal relationships, remember important context, and avoid missing the right time to check in.

## PoC Direction

- Build a pnpm-based monorepo so the web app, domain logic, and infrastructure adapters can evolve independently.
- Start with a Next.js application in `apps/web`.
- Keep relationship-management business logic in `packages/core` using hexagonal architecture.
- Use SQLite for local PoC development until Firebase project configuration is ready.
- Use Firebase Authentication and Firebase Storage for the first deployed service version.
- Design persistence through ports so Firebase Storage can later be replaced with PostgreSQL or another RDB adapter.
- Use Google authentication through Firebase Authentication.
- Use mock username authentication for local PoC development.
- Build app screens with Tailwind CSS and shadcn/ui.
- Keep the current client as Next.js while leaving room for React SPA, backend service, and React Native clients later.

## Architecture

- `apps/web`: Next.js UI and route handlers. This layer handles HTTP, browser state, and Firebase client authentication.
- `packages/core`: domain models, application services, and ports. This package does not import Firebase, Next.js, React, or database SDKs.
- `packages/firebase-storage`: adapter package that implements `packages/core` ports with Firebase Admin SDK and Firebase Storage.
- `packages/sqlite`: local development adapter that implements `packages/core` persistence ports with SQLite.

## Initial Scope

- Google sign-in.
- Mock username sign-in for local PoC.
- Register a person with name, relationship type, contact information, tags, notes, important dates, and check-in cadence.
- Record a contact or meeting with date, channel, summary, and next action.
- List people for the signed-in user.
- List recent contact records.
- List people who are due for a check-in.
- Store user-scoped data locally in SQLite or as JSON records in Firebase Storage.

## Later Changes Expected

- Replace Firebase Storage persistence with an RDB adapter.
- Split Next.js route handlers into a dedicated backend service when SPA and React Native clients need the same API.
- Add richer relationship graph, recurring reminders, conversation topic suggestions, and anniversary notifications.
