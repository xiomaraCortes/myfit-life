# MyFit Life — Blueprint
## MVP
Mobile-first, 3 cards per row, weekly agenda, strength training sets, body metrics, meals and progress. No personal data committed. Zero-cost target, subject to provider limits.
## Architecture
React + TypeScript + Vite, IndexedDB via Dexie, PWA via vite-plugin-pwa. GitHub Pages static hosting. Supabase Auth/PostgreSQL with RLS in phase 2. Offline records remain device-local until sync is implemented.
## Data
Workout set: id, date, exercise, set, kg, reps. Body metric: id, date, weight, waist, hip. Meal and task records in subsequent iteration. UUIDs for future sync; validate numeric input; JSON export/import planned.
## Acceptance
Three columns at 375px; persist records after reload; no credentials or personal records in source; build passes; installable over HTTPS. Test on iPhone before release.
## Delivery
Feature -> develop -> main. No deployment until reviewed.