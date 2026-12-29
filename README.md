# Prepwise - AI Mock Interview Platform

Prepwise is a responsive mock interview practice app. Choose a role, experience level, interview type, and question count, then answer interview questions and review feedback.

## Features

- Dashboard with interview quick starts
- Technical, behavioral, mixed, and system-design interviews
- 3, 5, 7, or 10 questions per session
- Question-by-question answer flow with progress
- Gemini-generated questions and answer feedback when configured
- Local fallback questions and feedback when Gemini is unavailable
- Responsive layout for desktop and mobile

## Technology

- React 19, TypeScript, Vite, Tailwind CSS 4
- Express and Node.js
- Google Gemini SDK (server-side only)

## Run locally

Install Node.js, then run:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Gemini configuration

Gemini is optional. To enable it, copy `.env.example` to `.env` and set `GEMINI_API_KEY` in `.env`. Restart the development server after changing environment variables. Keep `.env` private and never commit or share the key.

Without a key, the app still runs using fallback questions and feedback.

## Checks

```bash
npm run lint
npm run build
```

Use practice content only. Avoid entering passwords, confidential employer information, or other sensitive personal data.
