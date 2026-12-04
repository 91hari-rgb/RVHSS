# Rebuild the RVHSS Chokli website and staff portal on another Claude account

This document has three parts:

1. **What to send them**: the files the new person needs.
2. **Setup steps**: how they connect a GitHub repository (Claude on the web) or link a folder on their computer (Claude desktop app).
3. **The prompt**: one message they paste into Claude, which builds everything from scratch.

---

## Part 1. What to send them

Send these four things (email, WhatsApp or a shared drive):

| File | What it is |
| --- | --- |
| `School_Diary.pdf` | The RVHSS School Diary 2026–27 (40 pages, mostly Malayalam) |
| `Page-39.pdf` | The "Memories, Milestones, Moments" photo collage page |
| `reference-layout.webp` (or .png) | The screenshot of the website layout to follow (the Markaz Al Bassam page) |
| This document | Setup steps and the prompt |

Ask them to rename the files exactly as in the table, so the prompt can find them.

The diary contains photos and names of students. Share it only with people who should have it, and
ask them to keep the repository **private**.

---

## Part 2. Setup steps

Choose **one** of the two options.

### Option A: Claude on the web, with a GitHub repository (recommended)

Claude works in the cloud and saves everything to their GitHub repository.

1. **Create a GitHub repository.** At [github.com/new](https://github.com/new), create a
   repository named `rvhss-website`, set it to **Private**, and tick **Add a README file**
   (Claude needs the repository to have at least one commit).
2. **Connect GitHub to Claude.** Sign in to Claude, open
   [claude.ai/connect-github](https://claude.ai/connect-github), connect the GitHub account, and
   install the **Claude GitHub App** on the `rvhss-website` repository when asked.
3. **Start a session on that repository.** Open [claude.ai/code](https://claude.ai/code), choose
   the `rvhss-website` repository in the repository picker, and start a new session.
4. **Attach the files.** Use the attach (paperclip) button to add `School_Diary.pdf`,
   `Page-39.pdf` and `reference-layout.webp` to the first message.
5. **Paste the prompt** from Part 3 into the same message and send it.
6. **When Claude finishes,** it pushes the work to a branch in their repository. They can open
   a pull request on GitHub and merge it into `main`.

Optional, to have the design skills in every future session: in the session's cloud environment
settings, add this setup script (or ask Claude to do it, it can propose the change):

```bash
npm install -g ui-ux-pro-max-cli || echo "ui-ux-pro-max-cli install failed"
uipro init --ai claude --global || echo "uipro skill install failed"
```

### Option B: Claude desktop app, with a folder on their computer

Claude works directly in a folder on their own computer.

1. **Install the Claude desktop app** from [claude.ai/download](https://claude.ai/download) and
   sign in.
2. **Make a project folder,** for example `Documents/rvhss-website`, and inside it a folder named
   `source`. Put `School_Diary.pdf`, `Page-39.pdf` and `reference-layout.webp` in `source`.
3. **Open Claude Code in the app** and choose the `rvhss-website` folder as the folder to work in.
   (If they use a terminal instead: open a terminal in that folder and run `claude`.)
4. **Paste the prompt** from Part 3, and add one line at the top:
   `The attached files are in the source/ folder.`
5. Claude may ask permission before running commands or creating files. They should allow it
   for this folder.

It helps to have **Python 3** and **Node.js** installed on that computer. Claude uses them to read
the PDF, prepare the photos and test the pages. If they are missing, Claude will say so.

### Plugins (both options)

The prompt asks Claude to use two design skills:

- **frontend-design**: enable it from their Claude plugin catalog, or in Claude Code type `/plugin`
  and search for `frontend-design`.
- **ui-ux-pro-max**: Claude can install it itself with
  `npm install -g ui-ux-pro-max-cli` and `uipro init --ai claude`.

Both are optional. Claude builds the site without them, following the design rules in the prompt.

### Alternative: reuse the existing code instead of rebuilding

If they only need the finished site, not a fresh build: on GitHub, open
`91hari-rgb/RVHSS` → **Settings** → **Collaborators** and invite them. The finished work is on the
branch `claude/bold-albattani-nnenwo`. They can then start a Claude session on that repository.

---

## Part 3. The prompt

Copy everything inside the box below.

````text
Build the official website and a staff portal for Ramavilasam Higher Secondary School (RVHSS),
Chokli, Kannur, Kerala, in this repository. Work through it end to end without stopping for
approval unless you are blocked, then commit and push.

ATTACHED FILES
1. School_Diary.pdf: the school's 2026-27 diary, 40 pages, mostly in Malayalam.
2. Page-39.pdf: a "Memories, Milestones, Moments" photo collage.
3. reference-layout.webp: a screenshot of a website whose LAYOUT I want you to follow.

BEFORE YOU START
- Use the frontend-design skill and the ui-ux-pro-max skill if they are available. If
  ui-ux-pro-max is missing and npm works, install it: `npm install -g ui-ux-pro-max-cli` then
  `uipro init --ai claude`. Treat their suggestions as advice: my instructions below win.
- Read the WHOLE diary. The PDF is large, so read it in page ranges, and render pages at high
  resolution (for example pdftoppm -r 220) to read the Malayalam accurately. Translate everything
  useful into plain English. Section 3 below has my own translation; use it to cross-check.
- Note: the PDF's page order is not the printed order (the cover comes first, then printed
  pages 10-18, then photo pages, and the history pages 7-9 are near the end).

====================================================================
1. DELIVERABLES
====================================================================
a) A static, single-page school website: index.html + assets/css/style.css + assets/js/main.js
   + assets/img/ (photos as optimised WebP). No build step, no framework. It must work on
   GitHub Pages or any static host.
b) A staff portal in /portal (login, attendance, marks, exam results, activities, students,
   reports) with a demo mode and a Supabase back end. Full spec in section 7.
c) A shareable prototype: two self-contained HTML files in /prototype (CSS, JS and images
   inlined) generated by scripts/build_prototype.py. Spec in section 8.
d) README.md explaining the structure, every placeholder to fill in, how to go live with
   Supabase, and how to rebuild the prototype.

====================================================================
2. VERIFIED SCHOOL FACTS (use exactly)
====================================================================
- Name: Ramavilasam Higher Secondary School (RVHSS), Chokli
- Location: Chokli P.O., Thalassery Education District, Kannur District, Kerala 670672
- Government-Aided | Kerala State syllabus (SCERT for classes 5-10, DHSE for Plus One/Plus Two)
- Founded 1957 (69 years). Higher Secondary section from 1998. Diamond Jubilee 2017.
- Classes 5-12 (Upper Primary, High School, Higher Secondary), co-educational,
  Malayalam and English medium
- Codes: School (HS) 14030 | HSS 13053 | UDISE 32020500324
- Principal: Prasandan Thacharath (from Sametham records: show a small "verify name" note)
- Headmistress (HS): Smitha N. (confirmed by the diary, which has her photo)
- Present manager: Sri K. Praseed Kumar
- About 2,800+ students, 90+ teachers, 61 classrooms of which 57 are HiTech smart classrooms,
  computer lab with 47 computers, science labs, library with 2,000+ books, multimedia room,
  football ground, solar-powered campus, CCTV and public address system, mid-day meal kitchen
- Phone 0490 2338986 | Email ramavilasam@gmail.com | Office hours Mon-Fri 9:30 AM - 4:30 PM
- Motto (on the crest): ഉണരുക · ഉത്സാഹിക്കുക · ഉയരുക = "Awake. Strive. Rise."
  The crest shows mountains, a rising sun, a lotus and an open book inside a laurel wreath.

====================================================================
3. CONTENT FROM THE DIARY (my English translation, for cross-checking)
====================================================================
HISTORY (printed page 8, written by the Headmistress)
- Chokli is the land of the Oorachery Gurukkanmar, the teachers who passed the sweetness of
  Malayalam to Hermann Gundert. In this soil, rich in the history of letters, a small school was
  born as the life's work of a generous mind: the late Sri Kottayil Krishnan Master. It became
  the unblinking lamp of the village and grew into one of the best-known schools in Kerala,
  the pride of Chokli.
- Among those who supported it were the late Justice V.R. Krishna Iyer and Sri P.R. Kurup.
- Upgraded to Higher Secondary in 1998.
- After Manager C.K. Balan Master and his wife Smt. Sarojini, the school has been guided by their
  children Sri K. Ramesh Kumar, Sri K. Manoj Kumar, Sri K. Praseed Kumar and Sri C.K. Shibilal.
  Sri K. Praseed Kumar is the present manager. A close-knit management is the strength of the school.
- "The soul and spirit behind the institution" page:
  Sri Kottayil Krishnan Master, Founder Manager, 01-06-1957 to 04-11-1957
  Sri C.K. Balan Master, Manager, 05-11-1957 to 09-07-2006
  Smt. K.P. Sarojini, Manager, 10-07-2006 to 03-07-2020

ABOUT (printed page 9)
- New HiTech classrooms, science and IT labs, a good library and office, kept up to date by the
  management.
- Arts and sports get equal weight: karate, volleyball, football, athletics, and music
  instruments chenda, violin and keyboard.
- Special USS coaching, scholarship camps, strong SSLC results, and character-building units:
  NCC, Scouts & Guides, Junior Red Cross, Little KITEs.
- School buses run to many parts of the area. Every year the school is among the leaders in
  Kalolsavam, Sasthrolsavam, sports and other competitions, thanks to teachers, PTA and
  the community.

ACHIEVEMENTS 2025-26 (printed page 15 and photo pages)
- SSLC 2025-26: 100% pass. 39 full A+, 20 with 9 A+.
- NCC: 1st in state-level quiz; 2nd in state-level squad drill; took part in the National
  Trekking Camp and the Ek Bharat Shreshtha Bharat national camp; annual training camp: 1st in
  quiz, pencil drawing and tug-of-war, 2nd in debate, 3rd in chess; 1st place in the
  Intra-Directorate quiz (JD/JW); 23 cadets earned the NCC 'A' certificate (2024-25).
- Scouts & Guides: 25 Scouts and 55 Guides won the Rajya Puraskar.
- Junior Red Cross: 37 cadets earned grace marks.
- Little KITEs: 41 members earned grace marks with A grade; one student (programming) selected
  for the state-level camp.
- Sanskrit scholarship: 5 students. USS: 9 students. NMMS: 4 students.
- Kalolsavam: the Chokli Sub-District Kalolsavam was held at Ramavilasam; the school won the
  overall championship in UP, HS and HSS. State School Kalolsavam: A grade in 5 individual and
  3 group items; 32 students earned grace marks.
- Sports: represented Kerala at the National Badminton Championship. Represented Kannur district
  at the Kerala School Games in boxing, badminton, chess and athletics (high jump, 3 km walk),
  and at the Kerala Sports Council state volleyball and taekwondo championships. Kannur Revenue
  District: athletics 2 silver; boxing 1 gold, 1 silver; karate 1 silver, 4 bronze;
  taekwondo 1 gold, 1 silver; chess gold.
- The photo pages list the names of the SSLC full A+ (39) and 9 A+ (20) students, USS, NMMS and
  Sanskrit scholarship winners. List these NAMES in collapsible sections. Do NOT crop or publish
  individual student portraits. Group photos of units (NCC, Scouts, Guides, JRC) are fine.

SCHOOL TIMINGS (printed page 10)
- Study bell 9:30 AM, prayer bell 9:40 AM, classes begin 9:50 AM.
- Classes 9:40 AM-12:50 PM and 1:40-3:40 PM. Friday 9:30 AM-12:30 PM and 1:40-3:40 PM.
- After the 9:30 study bell students stay in class and study. Late arrivals enter class only
  with the Headmistress's permission.

FOR STUDENTS
- No leaving the campus during school hours. If a child must go home early, the parent gets the
  class teacher's permission and signs the student movement register at the office.
- Move quietly and in a line; after school walk in a queue on the side of the road to the bus
  stop; be orderly on buses and in public places.
- Keep the school clean; no paper or plastic on campus; bring your own drinking water and avoid
  plastic bottles. Take care of library books, furniture and electrical equipment.
- Buy textbooks from the school co-operative store. Bring the books needed every day and no other
  books or magazines. Bring your own instruments for exams.
- Bus fees by the 7th of every month. No unnecessary money.
- No mobile phones or electronic devices. No intoxicants of any kind.
- Uniform every day, including special classes.
- Take part in arts, literary and sports competitions. Respect teachers and officials.

UNIFORM
- Boys: navy blue trousers, white shirt tucked in, school belt, school badge stitched above the
  shirt pocket, hair neatly cut; no skinny-fit or low-waist trousers.
- Girls: white top with navy blue skirt, or churidar with overcoat, of suitable length; badge on
  the left side of the top; hair plaited on both sides with white ribbon; a head scarf, if worn,
  is white and pinned.
- No gold ornaments, fancy footwear, hair bands or flashy items.

FOR PARENTS
- Check the diary every day. Meet the Headmistress and teachers regularly.
- Progress cards are given at the class PTA after each major exam; sign and return them. A lost
  card means the parent must come to school for a new one.
- Meet the class teacher after every exam. Don't give children unnecessary money; discourage
  roadside snacks. No expensive jewellery (the school is not responsible).
- Encourage scholarship exams: NMMS, Sanskrit, USS, NTSE. Ensure children bring materials and a
  plate for the noon meal. Pay special and bus fees on time. Respond to diary notes.
- Please avoid visiting during class hours.
- Closing line: "This community looks forward to your full love and cooperation."

ATTENDANCE AND LEAVE
- Low attendance can lead to failing the annual exam.
- For leave, the parent writes the reason in the diary's leave record and signs; the student
  shows it to the class teacher the next day.
- Half-day leave only with a prior written request from a parent.

EXAMS: First Terminal, Second Terminal and Annual examinations.
SUBJECTS (UP/HS): First language, Malayalam II, English, Hindi, Social Science, Physics,
Chemistry, Biology (Basic Science in UP), Mathematics, IT, Health & Physical Education,
Art (drawing), Work Experience, Music.

====================================================================
4. PHOTOS
====================================================================
Extract photos from the PDFs (pdfimages / pdftoppm + Pillow), crop and save as WebP, keeping
assets/img/ under about 600 KB total:
- campus-gate.webp: the campus photo from the diary cover (hero image)
- crest-full.webp: the crest from the title page (printed page 3), rendered at high DPI
- founder-krishnan / manager-balan / manager-sarojini.webp: the three oval portraits
- hm-smitha.webp: the Headmistress photo on the history page
- ncc, scouts, guides-1, guides-2, jrc-up, jrc-hs.webp: unit group photos
  (check the printed caption on each photo so UP and HS are not swapped)
- heritage-collage.webp: the old-photos collage page
- 6-8 crops from Page-39.pdf (parade, inauguration ribbon-cutting, lamp lighting, crowd,
  new block with buses, students' circle, club banner, trophy group)
The diary images are low resolution (the cover photo is about 587 px wide). Keep
[PLACEHOLDER] notes so the school can swap in high-resolution originals.

====================================================================
5. DESIGN
====================================================================
LAYOUT: follow reference-layout.webp:
- The whole site sits in a white frame with large rounded corners on a light grey page.
- Header: crest + school name left; menu (Home, Our Story, Academics, Campus Life, Admissions,
  Notice Board, Contact) with the active item in the accent colour; a round icon button
  (staff login) and a dark pill "Admissions info" button on the right. It must stay on one line
  at laptop widths and collapse to a menu button below about 1140 px.
- Hero: centred Malayalam motto + English translation, a centred two-line headline
  "Nurturing Minds, Shaping Generations Since 1957.", a short centred intro, two pill buttons
  (filled "Admissions info", outlined "Explore academics"), then a big full-width rounded
  campus photo with a small caption chip.
- "Our story": text on the left, a two-column staggered photo collage on the right.
- A dark grey stats band with four tiles, each with an orange rounded-square icon:
  1957 founded | 2,800+ students | 57 smart classrooms | 100% SSLC pass 2025-26.
- "What guides us" (like the reference's Visi/Misi): a large rounded photo on the left; on the
  right the motto card and 6-7 light-grey list rows with an orange dot, each built from real
  diary facts. Do not invent an official vision/mission statement.
COLOURS: burnt orange and grey (they match the real building):
  orange #B4531E, deep orange #8F3E12, orange tint #FBEDE4, ink #1F2328, body text #3F454B,
  muted #687077, dark bands #2B3035 / #383E44, light rows #F3F4F4, lines #E3E5E6,
  page background #E6E7E8. Keep all text at 4.5:1 contrast or better.
TYPE: Plus Jakarta Sans for everything (weights 400-700, headings 600 with slight negative
  letter-spacing); Manjari for Malayalam text. Load from Google Fonts with fallbacks.
STYLE: minimal and spacious, pill-shaped buttons and filters, 16-28 px rounded cards, SVG line
  icons (no emoji), no gradients, no all-caps labels, motion only on hover/press, respect
  prefers-reduced-motion. Mobile first; no horizontal scroll at 390 px.
Do NOT use childish fonts (Comic Neue, Baloo) or indigo colours even if a design tool suggests
them: this is a 69-year-old institution.

====================================================================
6. PAGE SECTIONS (single page, in this order)
====================================================================
Hero -> Our story + collage -> stats band -> What guides us -> Milestones (cards: 1957 founding,
1998 Higher Secondary, 2006 Smt. K.P. Sarojini manager, 2017 Diamond Jubilee, 2020s HiTech
campus, 2025-26 Kalolsavam hosts and champions) -> "The soul and spirit behind the institution"
(4 manager cards incl. a placeholder photo for Sri K. Praseed Kumar) -> Principal and
Headmistress cards with [PRINCIPAL_MESSAGE_TEXT] / [HM_MESSAGE_TEXT] placeholders ->
Academics (pill tabs: Upper Primary 5-7, High School 8-10, Higher Secondary with Science /
Commerce / Humanities stream cards tagged [VERIFY_EXACT_STREAM_COMBINATIONS]; exam cycle row) ->
Proud moments of 2025-26 (dark section: 100% big number, six achievement cards, collapsible
name lists) -> Campus life (NCC/SPC/NSS, Scouts & Guides, Little KITEs, JRC, Arts & Kalolsavam,
Sports, School bus) + Our campus (6 facility cards) -> Admissions (Classes 5-10 direct admission
steps + documents: TC, birth certificate, Aadhaar, photos, bank details; Plus One via HSCAP at
hscap.kerala.gov.in with school code 13053, [ADD_QUOTA_DETAILS_IF_APPLICABLE]; fee and
scholarship note: USS, NMMS, NTSE, Sanskrit, e-Grantz) -> Parent corner (dark timings table +
accordions: For parents, Uniform, Attendance & leave, For students) -> Notice board (filter pills
All / Exams / Admissions / Events; sample entries marked as samples, including
[UPDATE_NOTICE_1: Plus One Admission Schedule], [UPDATE_NOTICE_2: Annual School Kalolsavam &
Sports Meet], [UPDATE_NOTICE_3: PTA General Body Meeting]) -> Gallery (masonry, real photos +
placeholders for old 1957 building, smart classrooms, Kalolsavam stage) -> Alumni callout
(orange, [GOOGLE_FORM_LINK_PLACEHOLDER]) -> Contact (dark: contact list with codes, Google Map
of "Ramavilasam Higher Secondary School, Chokli, Kannur, Kerala 670672" loaded lazily with an
"Open in Google Maps" fallback, a "Staff portal" card with a Staff login button, links to
Sametham, KITE, DHSE Kerala, Pareeksha Bhavan) -> footer (copyright, Malayalam motto,
Staff login, Back to top).
Use visible [PLACEHOLDER] tags (styled dashed chips) for anything the school must supply.

====================================================================
7. STAFF PORTAL (/portal)
====================================================================
Plain HTML/CSS/JS, same look as the website (Plus Jakarta Sans, pills, rounded panels, dark grey
top bar). Files: portal/index.html, portal.css, app.js, config.js, supabase/schema.sql.
Storage layer with one interface and two back ends:
- DEMO MODE when config.js is empty: fictional sample students (classes 6C, 8A, 10B, Plus One A),
  12 days of attendance, first terminal results, some activities, stored in localStorage.
  Demo logins: hm@demo.school (admin) and teacher@demo.school (teacher, class 8A),
  password demo123. A clear banner says not to enter real student data.
- SUPABASE when config.js has the project URL and anon key: email/password login, a staff
  profile table, row-level security so only active staff can read/write and only admins
  (HM/Principal) can delete; sign-up disabled; staff invited by the admin.
Screens (left sidebar, top tabs on phones):
- Dashboard: students on roll, % present today, classes marked today ("Mark now" buttons),
  recent achievements.
- Attendance: class + division + date; everyone starts Present; per-student Present / Absent /
  Half day / Late with a reason field; "Mark all present"; save upserts by student+date.
  On phones each student becomes a stacked row.
- Academics: continuous evaluation marks by term, type (class test, assignment, project,
  seminar, practical, portfolio), subject and max marks, with remarks.
- Exam results: First Terminal / Second Terminal / Annual / Model exam; marks per subject; grades
  computed on the Kerala 9-point scale (A+ >= 90%, A >= 80, B+ >= 70, B >= 60, C+ >= 50,
  C >= 40, D+ >= 30, D >= 20, else E); invalid marks block saving; class result sheet with
  totals and CSV download.
- Activities: add Kalolsavam / Sasthrolsavam / sports / NCC / Scouts & Guides / JRC / Little
  KITEs / scholarship achievements with event, item, level (school to national), result, grade,
  date; filter; CSV; admin-only delete with an in-page confirm.
- Students: class register; add one, or paste a class list ("admission no, name, roll");
  duplicate admission numbers blocked; edit; admin "remove from roll" keeps past records.
- Reports: student report (attendance %, absences, exam results by exam, CE totals,
  achievements) and monthly class attendance with below-75% flags and CSV.
- Staff: list of logins and how to add or remove staff.
Escape all user text before inserting it into HTML. noindex the portal.

====================================================================
8. SHAREABLE PROTOTYPE (/prototype)
====================================================================
scripts/build_prototype.py builds prototype/rvhss-website.html and
prototype/rvhss-staff-portal.html: CSS, JS, config and every image inlined as data URIs,
Supabase script removed (demo mode only), and the Staff login / School website links pointing
at each other's file name. It must fail if any local file reference remains. Test by copying
only the two files into an empty folder and opening them from there.

====================================================================
9. QUALITY CHECKS BEFORE YOU FINISH
====================================================================
- Screenshot desktop (1366 px) and phone (390 px) with Playwright; fix anything that overflows,
  wraps badly or looks broken. No horizontal scroll at any width.
- Test the portal end to end: wrong password message, demo login, save attendance, out-of-range
  marks blocked, save marks, add an activity, paste a class list, duplicate admission number
  blocked, both reports.
- Visible keyboard focus, alt text on every image, labels on every form field.
- Commit with clear messages and push. Then give me a short summary: what was built, what you
  checked, and the list of placeholders the school still needs to fill.
````
