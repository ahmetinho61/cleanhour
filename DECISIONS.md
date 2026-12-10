# Decisions

Short notes on judgment calls made while building CleanHour unattended.

- **GitHub CLI missing:** `gh` is not installed on this machine, so `gh auth status` cannot succeed. Installing it would not help either: logging in needs an interactive browser/device flow that nobody can complete right now. Decision: do not push; write the manual publish steps to SUMMARY.md (step 4.3 of the brief).
- **Model check:** prototype run gives annual generation-weighted average 426.9 g/kWh and coal share 32.2% (target ~427 / ~32%). The annual figure is the generation-weighted mean over the 4 × 24 season-hours (each season weighted equally).
- **Wind shape:** uses `h` (start of the hour) exactly as specified, not the hour midpoint.
- **Optimizer ties:** the usual start is always a candidate. Ties go to lower CO₂ (Bill mode) or lower cost (Climate mode), then to the slot closest to the usual time, so a flat tariff in Bill mode keeps the usual time.
- **Win-win "none":** the usual time always qualifies. "None" means no other slot beats it on the score `co2/co2_usual + tl/tl_usual`.
- **Usual start outside the window:** allowed; it is still used as the baseline.
- **Turkish time suffix:** "11:45'te / 22:00'de / 18:30'da" is chosen from how the time is read aloud, so the result line reads naturally.
- **Playwright:** installed as a devDependency with `PLAYWRIGHT_BROWSERS_PATH=0`, so Chromium lives inside `node_modules` (project only). Pinned to 1.57.0 because 1.49.x has a high-severity advisory (GHSA-7mvr-c777-76hp).
- **Share link vs. localStorage:** the share link carries season, mode, tariff, appliances, households and any uploaded CSV, but not the language (the recipient keeps their own). localStorage keeps the language but not the season, so the season is always picked from today's month on a fresh visit.
- **CSV timestamps:** the hour is taken literally from the timestamp and treated as Istanbul time; time zone suffixes are ignored. Lines with `;` or tab separators and decimal commas are also accepted.
- **.ics recurrence:** 7+ runs/week → daily; otherwise weekly on evenly spread days (3 → Mon/Wed/Fri, 5 → Mon/Tue/Wed/Fri/Sat). The first event is the next matching day from tomorrow. Times are tagged `TZID=Europe/Istanbul` with a fixed +03:00 VTIMEZONE.
- **"Hidden conflict" rule:** shown when the three-time tariff makes night the cheapest band and the night (22–06) mean intensity is above the daily mean. "Y% dirtier" compares the night mean with the cleanest hour.
- **Chart:** drawn at the container's real pixel width (redrawn on resize), so labels stay readable at 390 px instead of being scaled down.
- **Tests:** a plain Node script (`tests/run.mjs`) drives Playwright directly instead of `@playwright/test`. It has fewer moving parts and needs no config. It writes screenshots to `screenshots/` and the downloaded .ics to `test-results/` (git-ignored).
- **KPI wording:** on red cards the number and the words are on separate lines ("+58,8 kg" / "DAHA FAZLA CO₂") so the card does not wrap into three lines at 390 px.
- **Number inputs:** Chromium shows decimal commas in number fields because of the OS (Turkish) locale, even in the English UI. Left as is; it is browser behaviour.
- **Publishing (later run):** after `gh` was installed and logged in (account `ahmetinho61`), the repo `cleanhour` was created as public and pushed, and Pages was enabled for `main` / root through `gh api`. The site was built within ~10 s and the full test suite passed against the live URL. `tests/run.mjs` now accepts `CLEANHOUR_URL` to point at any deployment.
- **Redesign (plain-language, white-label):** the page now opens with a one-sentence result, short explanations on every section and field, appliance settings and the calculation table folded into `<details>`, the preferences grouped in one section, and the model details moved to an FAQ. Branding and defaults live in a single `BRAND` block so a supplier can rebrand it without touching the logic. The calculation logic is unchanged.
- **Chart as bars from zero:** the curve chart was replaced by 24 hourly bars starting at 0, coloured green→brown, with a tariff price strip underneath. Bars that start at zero do not exaggerate the differences, and colour is easier for the public to read than a g/kWh axis.
- **Web address:** the user chose to keep `ahmetinho61.github.io/cleanhour` for now. A free GitHub organisation (e.g. `cleanhour-app.github.io`) or a custom domain can be added later.
