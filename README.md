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
