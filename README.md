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

## Admin dashboard (/admin)
1. Run `supabase/admin.sql` in the SQL Editor (Step 1).
2. Sign up on the live site with your admin email, then run Step 2 at the bottom of that file to make that account the admin.
3. Open `/admin`. Anyone who is not an admin is sent to the home page, and the database refuses their requests as well.

## Feedback form (Resend)
The Help page posts to `api/send-feedback.js`, a Vercel serverless function. In Vercel, under Settings > Environment Variables, add:
- `RESEND_API_KEY`: a Resend key with Sending access (mark it Sensitive, do not prefix it with `VITE_`)
- `FEEDBACK_TO_EMAIL`: the inbox that receives feedback
- `FEEDBACK_FROM_EMAIL` (optional): a sender on a domain you verified in Resend. Without it, `onboarding@resend.dev` is used, which only delivers to the email your Resend account was created with.

Redeploy after changing variables. Locally, use `vercel dev` (the plain `npm run dev` server has no `/api`).

## Study notes and videos (More resources)
After a quiz, the results page shows a "More resources" section for that topic.
- The study-notes PDFs are in `public/notes/`. Replace a file with the same name to update it.
- YouTube videos are listed per topic in `src/data/resources.json`, in the `videos` list: `{ "title": "...", "channel": "...", "kind": "video" | "playlist" | "search", "url": "https://www.youtube.com/..." }`. Only youtube.com and youtu.be links are shown.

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
