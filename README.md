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

## Sign in (Supabase)
1. Create a project at supabase.com and copy `.env.example` to `.env`, then fill in the project URL and anon key.
2. Run `supabase/schema.sql` in the dashboard (SQL Editor) to create the `profiles` table and its sign-up trigger.
3. Restart `npm run dev`. Run `npm run typecheck` to check the TypeScript files.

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
