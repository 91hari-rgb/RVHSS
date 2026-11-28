# RVHSS Chokli — School Website

Static, single-page website for Ramavilasam Higher Secondary School, Chokli (Kannur, Kerala).
No build step: open `index.html` in a browser, or host the folder on any static host (GitHub Pages, Netlify, etc.).

```
index.html            all content
assets/css/style.css  styles (burnt orange + slate grey, from the campus facade)
assets/js/main.js     menu, tabs, notice filters, lazy Google Map
assets/img/           photos taken from the School Diary 2026–27 (WebP, ~500 KB total)
```

## Before going live
Search `index.html` for `[` to find every placeholder tag, for example:

- `[PRINCIPAL_MESSAGE_TEXT]`, `[HM_MESSAGE_TEXT]`, `[PRINCIPAL_PHOTO_PLACEHOLDER]`, `[MANAGER_PHOTO_PLACEHOLDER]`
- `[VERIFY_EXACT_STREAM_COMBINATIONS]`, `[ADD_QUOTA_DETAILS_IF_APPLICABLE]`, `[VERIFY_SPC_NSS_UNITS]`
- `[UPDATE_NOTICE_1/2/3]` and sample dates on the notice board
- `[GOOGLE_FORM_LINK_PLACEHOLDER]` (also set the alumni button's `href`)
- Gallery, sports, Kalolsavam, Little KITEs and school-bus photo placeholders

Images from the diary are low resolution (scanned print). Replace them with originals where possible,
especially `campus-gate.webp` (hero) and `crest-full.webp` (logo).

The principal's name is from Sametham records and is marked "verify name" on the page.

## Staff portal (`/portal`)

A login area for teachers and office staff, linked from the site footer ("Staff login").

| Screen | What staff do there |
| --- | --- |
| Dashboard | See which classes have marked attendance today and recent achievements |
| Attendance | Mark Present / Absent / Half day / Late for a class and date, with reasons |
| Academics | Continuous evaluation marks (class tests, assignments, projects…) per term and subject |
| Exam results | Terminal, annual and model exam marks; grades on the Kerala 9-point scale; class result sheet + CSV |
| Activities | Kalolsavam, Sasthrolsavam, sports, NCC, Scouts & Guides, JRC, Little KITEs, scholarships |
| Students | Class register: add one student or paste a whole class list; edit; remove from roll (admin) |
| Reports | One student's attendance, marks and achievements; monthly class attendance with below-75% flags + CSV |
| Staff | Who can log in (admin) |

Roles: **admin** (HM / Principal) can do everything including deletions; **teacher** can add and edit records.

### Demo mode (default)
With `portal/config.js` left empty, the portal runs on made-up sample data stored only in the browser.
Logins: `hm@demo.school` / `demo123` (admin) and `teacher@demo.school` / `demo123` (teacher).
Do not enter real student data in demo mode.

### Going live with real logins (Supabase, free tier)
1. Create a project at https://supabase.com.
2. In **SQL Editor**, run `portal/supabase/schema.sql`. This creates the tables and the access rules
   (only active staff can read/write; only admins can delete).
3. In **Authentication → Providers → Email**, turn off "Allow new users to sign up".
4. Invite each staff member from **Authentication → Users**, then add their row to the `staff` table
   (example SQL at the bottom of `schema.sql`). Give the HM / Principal the `admin` role.
5. Copy the project URL and the `anon` public key (Project Settings → API) into `portal/config.js`.
6. Host the site over HTTPS (GitHub Pages, Netlify…). The portal page is marked `noindex`.

Student records are personal data about minors: keep staff passwords private, remove access for
staff who leave (set `active = false`), and get the management's approval before going live.

## Shareable HTML prototype (`/prototype`)

Two self-contained files with every style, script and photo built in:

- `prototype/rvhss-website.html`: the full website
- `prototype/rvhss-staff-portal.html`: the staff portal in demo mode
  (`hm@demo.school` / `teacher@demo.school`, password `demo123`)

Open them by double-clicking, or send them as email or WhatsApp attachments. Keep both files in the
same folder so the "Staff login" buttons and "School website" link work between them. Fonts and
the map load when the device is online; everything else works offline.

These files are generated. After changing `index.html`, `assets/` or `portal/`, rebuild them:

```bash
python3 scripts/build_prototype.py
```
