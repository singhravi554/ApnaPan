# ApnaPan

**Apno ke liye, har din.**

*Remember the people. Keep your promises. Show up.*

A minimal, private personal relationship accountability assistant built with **Next.js 15**, **Tailwind CSS**, and **Supabase** — designed for easy deployment on **Vercel**.

It is not a social network, messaging app, dating app, contact-book replacement, or relationship-scoring app. It is a calm, private space for the people who matter most, with English and हिंदी support.

## Features

- Email sign-up and sign-in via Supabase Auth (with confirmation email flow)
- Add important people (Family, Friend, Partner, Relative, or Someone special) with optional notes
- Set reminders for calls, visits, messages, or occasions with one-tap date chips
- Track promises (optional due date automatically links a reminder)
- Warm completion & creation animations (checkmark draw, expanding ripple, sparkle burst, card glow, celebratory toasts)
- Simple, high-contrast UI with large tap targets and English / हिंदी toggle

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. Under **Authentication → Providers → Email**, keep email sign-up enabled.
4. Under **Authentication → URL Configuration**, add your local URL (`http://localhost:3000`) and your deployed Vercel URL so email confirmation links redirect back cleanly.

## 2. Environment variables

Copy `.env.example` to `.env.local` for local development, and add the same two values in **Vercel → Project Settings → Environment Variables**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 3. Run locally

```bash
npm install
npm run dev
```

## 4. Deploy to Vercel

1. Push this repository to GitHub.
2. Import it in [vercel.com](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Click **Deploy**. No extra server or build config is needed.
