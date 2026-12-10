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
