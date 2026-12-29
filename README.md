# Prepwise — AI Mock Interview Platform

Prepwise is a responsive web application for technical and behavioral mock interviews. It is being restored from an earlier application repository into an AI-assisted interview practice platform.

## Current features
- Responsive interview practice workspace and dashboard
- Technical and behavioral interview setup
- Role and experience-level selection
- Guided question-by-question practice with answer drafting
- Interview progress and feedback summary interface

## Technology
- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Express + Node.js
- Google Gemini SDK (server-side integration planned)

## Development
```bash
npm install
npm run dev
```

## Environment
Create a local `.env` file and configure `GEMINI_API_KEY` on the server. Never expose the API key in browser code or commit secrets to GitHub.

## Project status
The interface restoration is in progress. The feedback screen currently provides a clearly identified fallback summary when the AI feedback endpoint is unavailable. Gemini-backed question generation and answer evaluation are the next implementation steps.

## Safety and privacy
Use practice content only. Do not submit passwords, confidential employer information, or other sensitive personal data in interview answers.
