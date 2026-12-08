---
name: add-tiktoks
description: Add the latest @tommystunes TikToks to the Tommy's Tunes website. Use when Xander says "put up the tiktoks", "add the new tiktoks", "upload the recent tiktoks to the site", or invokes /add-tiktoks. Finds clips newer than the last pass, saves posters, lists them with links for Xander to place, then tags them exactly as he says.
---

# Add the new TikToks to the site

**The rule that matters most: Xander decides where every clip goes.** Never tag a clip to a page on your own. Fetch, list, wait, then apply his answer.

The source of truth is `js/data/tiktok-data.js`. Read its header comment first; it explains `people`, `services`, `pinned` and `shelved`.

## 1. Find the new clips

- Use Playwright to open `https://www.tiktok.com/@tommystunes`, wait about 4 seconds, and collect every `/video/<id>` link. The grid loads about 33 at a time, so scroll if the newest known id isn't on screen yet.
- Compare against the ids already in `tiktok-data.js`. Shelved ones count as known.
- Pinned clips sit at the top of the profile, so a few old ids appear first. Ignore them.

## 2. Get each clip's caption, date, views and poster

For each new id, open `https://www.tiktok.com/@tommystunes/video/<id>` in Playwright. Then read `__UNIVERSAL_DATA_FOR_REHYDRATION__` → `__DEFAULT_SCOPE__['webapp.video-detail'].itemInfo.itemStruct`. That gives you:

- `desc`: the account caption, which names the venue and crew (e.g. "MC Joe Cip", "DJ Anderson")
- `createTime`: the post date
- `stats.playCount`: the views
- `video.cover`: the full 1080x1920 cover

oEmbed and grid thumbnails are square crops, so don't use them. The cover URLs are signed and expire within days.

**Posters:**
1. Download each cover with a small Python `urllib` script into the session scratchpad. Send `User-Agent` and `Referer: https://www.tiktok.com/` headers.
2. Convert with `sips -s format jpeg -s formatOptions 72 -z 853 480 <src> --out assets/images/tiktok/<id>.jpg`.
3. Look at one or two of them. If one has letterbox bars, trim the bars before cropping to 9:16.
4. Delete the scratch files.

Bash here is 3.2. Long multi-line loops with `$(...)` get refused, so put loops in a Python script file.

## 3. Add them untagged

Append the clips to the end of `TIKTOK_DATA`, newest first, under a pass comment that follows the existing numbering:

```js
  /* --- <Nth> pass YYYY-MM-DD: N clips from <date> to <date>. Awaiting
     Xander's placement. --- */
  { id: '...', caption: '...', views: '1542', people: [], services: [] },
```

Each caption is one sentence in the site's own voice: no hashtags, no emoji, no em dashes. Name the crew member and venue when the account caption gives them. Write the crew name the way the site does, e.g. "Joe Cip.", "Mike N.", "Rich".

## 4. List them for Xander and STOP

Give a numbered list, newest first. Each entry has:
- a clickable markdown link `[short description](https://www.tiktok.com/@tommystunes/video/<id>)`. Never put URLs in code blocks.
- the post date
- the view count
- the crew named in the caption, or "No crew named"

Ask: "Where should each one go? Person and/or service page, or 'pass' to shelve it." Then wait for his answer.

## 5. Apply his placement exactly

- Person slugs come from `js/data/team-data.js` (e.g. `joe-cip`, `anderson`, `leo`, `pj`, `mike-n`, `richie`). Service slugs come from `js/data/services-data.js` (e.g. `weddings`).
- Caption names that map to slugs (confirmed by Xander): "DJ Dom" is `dominick` (Dom Masino never gets a video), "MC Mike L" is `mike`. "None" means the same as pass.
- "Pass" means add `shelved: 'Xander passed on it'` and leave the arrays empty.
- If he leaves someone off a clip whose caption mentions them, rewrite the caption so it doesn't name a person whose page the clip won't be on.
- Change the pass comment to "Placed by Xander."

## 6. Regenerate and verify

1. Run `node scripts/generate.js`. Person and service pages are generated and gitignored, so they must be rebuilt to see the change.
2. Make sure a local server is running (`python3 -m http.server 8780` in the background) if one isn't up already.
3. Check each page with Playwright. Read the 19-digit ids from the `.tiktok-card` innerHTML, and confirm each clip is on every page it was placed on and not on pages it wasn't.
4. Get the paths right. People are at `/person/<slug>/`. The event services use keyword URLs from `EVENT_URLS` in `scripts/generate.js`: `weddings` is at `/wedding-dj-long-island/`, `sweet-16-quinces` at `/sweet-16-dj/`, and so on. Everything else is at `/service/<slug>/`.

## 6b. Refresh the homepage TikTok strip

The `.social-strip` in index.html shows rounded TikTok totals. Pull all-time views, likes and shares from Metricool (brand 8396201, TikTok posts metrics TKPO07, TKPO08, TKPO10 from 2020 to today) and sum them. Round DOWN (4.84M becomes 4.8M+), and only change the numbers when a rounded figure goes up. Update the "Last checked" comment above the strip.

## 7. Report, don't push

Report with a short list of which page each clip landed on. Mention it if a page's grid is getting very long, since clips sort by views and new low-view ones land behind "Show more."

Don't commit or push until Xander says so. He batches deploys (each push costs a Netlify build credit) and prefers to push during paid office hours.
