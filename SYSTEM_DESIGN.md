# System Design — Rent & Flatmate Finder

## Overview

Rent & Flatmate Finder is a full-stack platform for matching room owners with compatible tenants. The core differentiator is an AI-powered compatibility engine that scores tenant–listing pairs, combined with real-time chat and email notifications. This document covers four key design areas: compatibility scoring, LLM integration, chat implementation, and notification flow.

---

## 1. Compatibility Scoring Design

### Scoring Architecture

The scoring system evaluates each tenant–listing pair on a 0–100 scale based on two primary factors: **budget match** and **location match**. Scores are computed once and persisted in the `compatibility_scores` table, keyed by a unique `(tenant_id, listing_id)` constraint. This avoids redundant LLM calls on every page load — scores are only recomputed when the tenant profile or listing details change.

### LLM-Based Scoring (Primary)

When a tenant browses listings, any unscored tenant–listing pairs trigger an LLM call using a structured prompt that passes the listing details (location, rent, availability, room type) and the tenant profile (preferred location, budget range, move-in date). The LLM returns a JSON response with a numeric score and a human-readable explanation. The response is parsed, validated (clamped to 0–100), and stored alongside a `computed_at` timestamp.

### Rule-Based Fallback

If the LLM call fails (API error, timeout, rate limit, or misconfigured API key), the system falls back to a deterministic rule-based algorithm:

- **Location scoring (0–50 points):** Case-insensitive string comparison. Exact match = 50, partial match (substring containment) = 30, no match = 0.
- **Budget scoring (0–50 points):** If the listing rent falls within the tenant's budget range, the score is based on proximity to the range midpoint (closer = higher, up to 50). If outside the range, the score is penalized proportionally to the distance from the nearest range boundary.

Fallback scores are flagged with `is_fallback = true` in the database, allowing easy identification during debugging, auditing, or demo scenarios. The fallback is logged to the server console with a warning message.

### Recomputation Strategy

Score staleness is handled through event-driven recomputation:
- When a **tenant profile** is updated (budget or location changes), all existing scores for that tenant are asynchronously recomputed.
- When a **listing** is updated (rent or location changes), all existing scores for that listing are recomputed.
- Recomputation is fire-and-forget (non-blocking) to avoid slowing down the update response.

---

## 2. LLM Integration Approach

### Provider Abstraction

The LLM service is designed as a provider-agnostic abstraction layer. The `LLM_PROVIDER` environment variable selects between `groq` (Groq Cloud, using an OpenAI-compatible chat completions endpoint) and `gemini` (Google Generative AI). Each provider has its own API format, but both are called through a unified `callLLM(prompt)` function that returns `{ score, explanation }`.

### Why Groq as Primary

Groq's free tier offers generous rate limits (~30 requests/minute, ~1000/day) with sub-second response times, no credit card required. The OpenAI-compatible endpoint simplifies the integration — same request format as GPT models. The model `llama-3.3-70b-versatile` handles the structured JSON scoring task reliably.

### Error Handling

All LLM calls are wrapped with a 15-second timeout and try/catch blocks. Failures never propagate to the HTTP response — they silently trigger the fallback. This means the application works fully without any LLM key configured, which is critical for local development and for evaluators testing the project without their own API keys.

### Prompt Design

The prompt is deliberately simple and structured: it passes JSON representations of the listing and tenant profile, explicitly requests a 0–100 score with explanation, and specifies the return format. The LLM is instructed to return `response_format: json_object` (Groq) or `responseMimeType: application/json` (Gemini) to ensure parseable output.

---

## 3. Chat Implementation

### Architecture

Real-time chat uses **Socket.IO** over WebSocket transport, falling back to HTTP long-polling if WebSockets are unavailable. The Socket.IO server is attached to the same HTTP server as Express, sharing port 5000.

### Authentication

Socket connections authenticate using the JWT token passed in the `handshake.auth` object. The server-side `io.use()` middleware verifies the token before allowing the connection, attaching `socket.userId` for subsequent event handlers.

### Conversation Model

Each accepted interest creates an implicit conversation. The `interest_id` serves as the conversation identifier — this eliminates a separate conversations table and naturally links every chat to a specific tenant–listing pair. Messages are stored in the `messages` table with `interest_id`, `sender_id`, `receiver_id`, `content`, and `created_at`.

### Message Flow

1. Client emits `join_conversation` with the interest ID.
2. Server verifies the interest exists, is accepted, and the user is a participant (either the tenant or the listing owner).
3. Server joins the socket to a room named `conversation_{interestId}`.
4. Client emits `send_message` with content.
5. Server persists the message to PostgreSQL, then broadcasts `receive_message` to all sockets in the room.
6. On reconnection/page refresh, the client loads message history via REST `GET /conversations/:id/messages` (paginated, 50 per page, ordered ASC).

### Typing Indicators

Optional typing indicators use `typing` / `stop_typing` events, broadcast to the room. The client debounces these events and auto-clears the indicator after 2 seconds of inactivity.

---

## 4. Notification Flow

### Email Triggers

Two email triggers exist in the system:

1. **High Match Alert (Owner):** When a tenant sends an interest request and their compatibility score with that listing exceeds 80, the owner receives an email with the tenant's name, score, and listing title. This is fired from the interest controller after the interest is created.

2. **Interest Response (Tenant):** When an owner accepts or declines an interest request, the tenant receives an email with the decision and listing details. Accepted emails encourage the tenant to start chatting; declined emails suggest browsing more listings.

### Provider Abstraction

The email service mirrors the LLM service's provider pattern: `EMAIL_PROVIDER` selects between `resend` (Resend API) and `brevo` (Brevo/Sendinblue SMTP API). Both are called through a unified `sendEmail(to, subject, html)` function.

### Failure Handling

Email sends are wrapped in try/catch and fire-and-forget — a failed email never blocks or crashes the API request. Failures are logged to console. If no email provider or API key is configured, the service logs the email details (recipient, subject) and returns without error, enabling full local development without email credentials.

### Notification Log

Every email trigger creates a record in the `notifications` table regardless of whether the email actually sent successfully. This provides an audit trail and can power an in-app notification feed in future iterations.

---

*Word count: ~790*
