
# Full App Upgrade: Dynamic, Real-Time, Database-Backed Yatra Saathi

## Overview

This is a large, multi-part upgrade that transforms the existing static prototype into a fully dynamic, database-backed, AI-powered travel companion. Every section of the app will receive real data flows, user-specific persistence, and live outputs.

---

## Part 1: Authentication — Login / Signup Page

**What it does:** Adds a login and signup screen. The user enters any email and password to register or sign in. After login, they are taken to the Home page. The app is protected — unauthenticated users cannot access any page.

**Implementation:**
- Create `src/pages/Auth.tsx` — a clean login/signup form with email + password fields.
- Use Lovable Cloud's built-in auth (email/password). Any valid email + password pair can be used to sign up and instantly get access.
- Auto-confirm email signups will be enabled so users are not blocked by email verification — they get access immediately after entering any credentials.
- Create `src/hooks/useAuth.ts` — a hook that listens to the auth state and exposes the current user session.
- Update `src/App.tsx` — wrap all routes in a protected route guard. Unauthenticated users are redirected to `/auth`. After login, redirect to `/`.
- Store user `id` in session for tying all data (trips, diary, expenses, checklist) to their account.

**Database migration:** Create a `profiles` table linked to auth users for storing display preferences in the future.

---

## Part 2: Database Tables

**All tables use Row Level Security (RLS) — each user only sees their own data.**

Tables to create via migration:

```text
trips
  - id (uuid, pk)
  - user_id (uuid, references auth.users)
  - destination (text)
  - date_from (date)
  - date_to (date)
  - travelers (integer)
  - status (text: 'upcoming' | 'completed')
  - created_at (timestamptz)

diary_entries
  - id (uuid, pk)
  - user_id (uuid)
  - title (text)
  - text (text)
  - mood (text)
  - location (text)
  - date (date)
  - photo_urls (text[])
  - created_at (timestamptz)

expenses
  - id (uuid, pk)
  - user_id (uuid)
  - category (text)
  - description (text)
  - amount (numeric)
  - date (date)
  - trip_id (uuid, nullable)
  - created_at (timestamptz)

checklist_items
  - id (uuid, pk)
  - user_id (uuid)
  - text (text)
  - checked (boolean)
  - created_at (timestamptz)
```

Also create a `diary-photos` storage bucket for photo uploads in the Diary.

---

## Part 3: Home Page Upgrades

**Real-time weather bar:**
- Use the browser's `navigator.geolocation` API to get the user's current latitude/longitude.
- Call the Open-Meteo free weather API (no API key needed) with those coordinates to fetch real temperature and weather condition.
- The weather bar on the home page will show the actual current temperature and condition (e.g., "32°C, Partly Cloudy") instead of the static "28°C, Sunny".

**"My Trips" — View All (dynamic):**
- Replace mock trips with a live query from the `trips` table filtered by `user_id`.
- The "View All" arrow button will open a full trips list page showing all saved trips.
- Trips saved from the Planner page will appear here automatically.

**Quick Action icons — all linked:**
- Plan Trip → `/planner` (already works)
- Safety → `/safety` (already works)
- Diary → `/diary` (already works)
- Expenses → `/expenses` (already works)
- Navigate → `/planner`
- Food → `/expenses` (with food filter)
- Parking → `/planner`
- **Stay → `/stay`** (new page, see Part 7)

---

## Part 4: Planner Page — Full Dynamic Upgrade

**All inputs become functional:**

1. **Destination input** — already functional, wire it to trigger predictions on Enter key too.
2. **Date picker** — replace the static "Select dates" button with a real calendar date range picker using the Shadcn Calendar + Popover components. Selected dates are stored in state and passed to the AI prediction.
3. **Traveler count** — replace static "4" with a +/- stepper input the user can adjust.
4. **AI Crowd Prediction** — already calls the edge function; update the edge function call to pass the selected dates and traveler count dynamically. Results auto-display after the call returns.
5. **Crowd level + weather cards** — auto-populate from AI response with real-time output for any destination entered.

**"Save Trip" button:**
- After getting a prediction, show a "Save Trip" button that writes the trip to the `trips` table in the database so it shows on the Home page.

**Packing Checklist — fully dynamic:**
- Load checklist items from the `checklist_items` database table for the current user.
- Default items are seeded on first login.
- **Plus (+) icon** at the top right opens an inline text input to add a new item.
- Each item has:
  - A checkbox to toggle checked/unchecked (updates DB instantly).
  - A long-press or swipe-left to reveal a delete (trash) icon.
  - A tap on the text to enter edit mode (inline text field).
- All changes sync instantly to the database.

---

## Part 5: Diary Page — Full Dynamic Upgrade

**New Entry flow:**
- The "New Entry" button opens a bottom sheet / modal with fields: Title, Description (text area), Location, Date, Mood selector.
- Photo upload: tapping the camera icon lets the user select images from their device. Photos are uploaded to the `diary-photos` storage bucket and the URLs saved in `diary_entries.photo_urls`.
- Voice note button records a short note (uses browser MediaRecorder API) and saves it as an audio blob, uploaded to storage.
- On save, the entry is inserted into the `diary_entries` table.

**Entries list:**
- Replace mock entries with a live query from the `diary_entries` table.
- Entries render with real photos from the storage URLs.
- Each entry card shows real date, mood, location, and truncated text.
- Tap an entry to expand it and view the full text + all photos.

**Delete entry:**
- Long press or swipe on an entry card to reveal a delete button.

---

## Part 6: Expenses Page — Full Dynamic Upgrade

**Add Expense form:**
- The "Add Expense" button opens a sheet/modal with:
  - Category selector (Food, Stay, Transport, Shopping, Tickets, Other).
  - Description text input.
  - Amount number input (₹).
  - Date picker (defaults to today).
  - Optionally link to an existing trip.
- On submit, inserts into the `expenses` table.

**Budget:**
- Allow the user to set a total budget (stored in the `trips` table or a user preference). Defaults to ₹10,000.
- Progress bar recalculates from live sum of all expenses.

**Category breakdown:**
- Dynamically computed from database data (sum per category).

**Food prices:**
- Expense entries show the actual amount entered by the user (already designed this way, just made live).

---

## Part 7: New "Stay" Page — Accommodation Finder

**Route:** `/stay`

**What it does:**
- User enters a destination (or it's pre-filled from the last Planner destination).
- User enters check-in date, check-out date, and number of guests (or these are pre-filled from Planner).
- Tapping "Search" calls a new `find-stays` edge function that uses the AI (Gemini via Lovable AI Gateway) to return a list of accommodation options — hotels, dharamshalas, guest houses — with details like:
  - Name, type (Hotel / Dharamshala / Guest House)
  - Price range per night (₹)
  - Capacity (how many people fit)
  - Key amenities
  - Scam warning if applicable
  - Star rating

**Pre-fill from Planner:**
- The Stay page checks `localStorage` / app state for the last destination and dates entered in the Planner, and pre-fills them automatically.

**Navigation:**
- The "Stay" quick action card on the Home page now routes to `/stay`.
- A new "Stay" tab or entry in the nav accessible from home.

---

## Part 8: AI Travel Assistant — Real-Time Chatbot

**On the Home page**, the AI assistant prompt box becomes a real interactive chatbot:
- Tap the prompt box to open a full-screen chat sheet.
- User types any travel question (e.g., "What should I do today in Tirupati?", "Is it safe to travel now?", "Best food near me?").
- A new `travel-chat` edge function sends the message to Gemini (via Lovable AI Gateway) with a system prompt that includes the user's current trip context (destination, date, traveler count from their saved trips).
- Response streams back and displays in a chat-bubble format.
- No API key needed — uses the existing LOVABLE_API_KEY.

---

## Part 9: New Edge Functions to Add/Update

| Function | Purpose |
|---|---|
| `crowd-predict` (update) | Already exists — update to use selected dates + traveler count |
| `find-stays` (new) | AI-powered accommodation suggestions for a destination |
| `travel-chat` (new) | AI travel assistant chatbot with trip context |

---

## Implementation Order

1. Run database migration (trips, diary_entries, expenses, checklist_items tables + storage bucket)
2. Add authentication (Auth page, protected routes, useAuth hook)
3. Upgrade Home page (real weather, live trips, linked icons)
4. Upgrade Planner page (date picker, traveler stepper, save trip, dynamic checklist)
5. Upgrade Diary page (new entry modal, photo upload, live entries)
6. Upgrade Expenses page (add expense form, live data, budget setting)
7. Create new Stay page + find-stays edge function
8. Create travel-chat edge function + wire up AI chatbot on Home page
9. Update App.tsx routes to include /stay and /auth

---

## Technical Notes

- Weather data comes from the **Open-Meteo API** (free, no key required) using the device's GPS coordinates.
- All AI calls use the existing **LOVABLE_API_KEY** via the Lovable AI Gateway — no new secrets needed.
- All user data is scoped by `user_id` with RLS policies so users never see each other's data.
- Photo uploads use Lovable Cloud's built-in file storage.
- The app remains fully usable even if AI calls fail — graceful fallback states are shown.
- The login is designed so that any email and password works — a new account is created automatically if the email doesn't exist yet (sign-up on first use).
