# Exam Prep Buddy

A free, mobile-friendly practice website for Ethiopian Grade 12 students. Version 1 covers Mathematics, Physics and English.

## Features
- Subject and topic selection, with difficulty and question counts
- Question bank loaded from JSON (`src/data/bank.json`)
- One question at a time, question grid, automatic scoring
- Results page with an explanation for every question
- Progress dashboard saved in the browser (localStorage)
- Optional 15 minute timed mode
- Works on Android phones and laptops

## Run it
```
npm install
npm run dev
```

## Sign in and progress sync (Supabase)
1. Copy `.env.example` to `.env` and fill in your project URL and publishable key. Never use a secret or service_role key in this app.
2. In the Supabase dashboard, run `supabase/schema.sql`, then `supabase/security_and_progress.sql` (SQL Editor).
3. Authentication > Providers > Email: turn off "Confirm email" and set the minimum password length to 8.
4. On Vercel, add the same two variables under Settings > Environment Variables. `vercel.json` adds the security headers.
5. Authentication > URL Configuration: set the Site URL to your live address.

## Adding questions
Add objects to `questions` in `src/data/bank.json`:
```
{ "id": "math-func-004", "subject": "math", "topic": "functions",
  "question": "...", "options": ["a", "b", "c", "d"], "correctIndex": 1,
  "explanation": "...", "difficulty": "easy", "source": "Grade 12 textbook, Unit 2" }
```
Subject ids: `math`, `physics`, `english`. Topic ids are listed under `subjects`.

## Tech
React, Vite, plain CSS, Google Fonts (Bricolage Grotesque, Instrument Sans).
