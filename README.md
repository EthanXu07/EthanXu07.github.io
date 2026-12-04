# Personal website: pixel edition


## Editing

Pages are built from `src/` by a small script (no dependencies):

```sh
node tools/build.mjs
```

| File | What it controls |
|---|---|
| `src/data/experience.json` | Experience entries → also the skill tree links |
| `src/data/projects.json` | Projects, publications and trophies for the vault page. Each project is a chest: `rarity` (legendary / epic / rare / common) tints the chest and card, `stats` are the `[label, value]` lines on its loot card, `skills` become tags linking to `/skills/#skill-<id>` |
| `src/data/skills.json` | Skill tree branches (mirrors the résumé's Technical Skills + a Specialties branch). "Used ×N" = how many experience entries/projects list it in their `skills`; the rest show "On résumé" |
| `src/interests.json` | The library: one book spine, open book and page per interest. `call` is the Dewey Decimal call number, `spine` the book colour, `description` the paragraph shown in the open book and on the page. `photo` / `gallery` currently point to generic stock photos in `assets/interests/photos/` (CC0 / public domain, see `CREDITS.md`). Swap in your own photos by replacing those files or changing the paths. An optional `favorites` list (see Webnovels & anime) shows in the open book on the library page: add a line to add a title. An entry can be `{label, url}` to make it a link. An optional `feature` (`{label, url}`) adds a gold button next to *Read the full volume* in the open book (Webnovels & anime uses it for the Reverend Insanity viewer). Each entry in `sections` is a chapter on the interest's page: `body` is one paragraph or a list of paragraphs, an optional `list` adds a short bulleted list under them and `after` adds paragraphs below the list. `image` + `caption` put a photo at the top of the chapter (`*-chN.jpg`, at most 960 wide, uncropped; `imageSize` is its [width, height]); `credit` prints a photo credit under the caption, needed for the CC BY / BY-SA photos listed in `CREDITS.md`. `links` adds buttons under a chapter; give a link `style: "btn-gold"` to make it the main button |
| `src/pages/*.html` | Page bodies (home, contact, templates) |
| `src/layout.html` | Nav bar, page ending (goal flag + next-world button, built by `ending()` in `tools/build.mjs`) and résumé pop-up shared by every game page |
| `leaderboard.js` + `tools/leaderboard.sql` | Title-screen game leaderboard (speedrun time + high score). After a run the name box is pre-filled; chips offer up to 3 names used in this browser plus made-up defaults (🎲 for more), and "Save as a guest" posts as `Guest-123` without remembering a name. Until `SITE.supabase` in `site-config.js` has a Supabase URL + anon key, scores are only saved in each visitor's browser. To make it global: create a free Supabase project, run `tools/leaderboard.sql` in its SQL editor, then paste the Project URL and anon key into `site-config.js` |
| `guest-wall.js` + `tools/guest-wall.sql` | Guest wall on the home page, under "Explore my work": a shared r/place-style 160×60 pixel canvas. Click or drag to paint, eraser, brush sizes 1/2/4, no cooldown; live for every visitor. Wipe it with `delete from public.guest_pixels;` in the Supabase SQL editor, or an area with `... where x between 10 and 40 and y between 0 and 20` |
| `reverend-insanity/` | *Reverend Insanity in motion* at `/reverend-insanity/`: a scroll-animated landing page and an animated scene for each of the novel's 2,334 chapters (`/reverend-insanity/chapter/?n=N`). Hand-written static files, not built by `tools/build.mjs`. Everything about it (data, design, how to add chapters, session log) is in `reverend-insanity/PROGRESS.md` |
| `card/index.html` | Business card (hand-written, not generated). Linked from the Contact page's button (`/contact/`), or directly at `/card/`. Links come from `site-config.js` |
| `COPIES` in `tools/build.mjs` | `ethanxu.dev/home/` (`assets/resume-home.pdf`) and `ethanxu.dev/root/` (`assets/resume-root.pdf`): full copies of the site (every page, links stay inside each) with their own résumé and Grad date. The main site is unchanged. To swap a copy's résumé, run `./update-resume.sh --home` or `--root` with the new PDF's path (copies it, bumps `?v=`, rebuilds and pushes) |

Edit, rebuild, then commit the generated `index.html` files along with `src/`.

