# CleanHour

**Shift your washing machine, dishwasher or EV charger to the cleanest hours of Türkiye's grid, and see the CO₂ and money it saves.**

**Live demo:** https://ahmetinho61.github.io/cleanhour/

![CleanHour on desktop](screenshots/hero.png)

Built for **Green Shift Hacks 2026**. It is a single static `index.html` (HTML + CSS + vanilla JS) with no framework, build step, backend or external library.

## The problem

Türkiye's electricity is still about one-third coal, and how dirty it is changes a lot over the day. Around midday, solar pulls the grid's carbon intensity down to ~380 g CO₂/kWh in winter. At night and in the evening peak it climbs above 500 g/kWh.

Many home loads are flexible. Whether the laundry runs at 19:00 or at 11:45 rarely matters, but the CO₂ does. There is also a **hidden conflict**: the three-time tariff makes **night** the cheapest time, while night is one of the **dirtiest** times. People who shift load to save money can end up raising their emissions without knowing it.

## What it does

- For each appliance you give: kWh per run, duration, runs per week, your usual start, and the window it may run in (the window can cross midnight). CleanHour then suggests a start time, for example *"Start at 11:45 (instead of 19:00)"*, with CO₂ and TL per run and per year.
- **Three modes:**
  - **Climate:** lowest CO₂.
  - **Win-win (default):** only times that are both cleaner **and** cheaper than your usual time. If there are none, it keeps your usual time and tells you so.
  - **Bill:** cheapest time. If CO₂ goes up, it is shown in red.
- **KPIs:** CO₂ avoided per year, % cut in appliance emissions, yearly bill change, and equivalents (car-km, trees).
- **24-hour chart:** a green-to-brown intensity curve with the peak and night tariff bands, and bars for the usual and suggested runs (split in two when a run crosses midnight). Hover to see the hour, g/kWh, TL/kWh and the source mix.
- **"If more homes did this":** scales your saving from one home up to Türkiye's 44.2 million households.
- **Your own data:** upload a CSV (`hour,gCO2` or `2026-12-01 13:00,312`) to replace the model.
- **Add to calendar (.ics):** recurring events at the suggested times, with a reminder 5 minutes before.
- **Share link:** the full state is encoded in the URL hash, and it is also saved in `localStorage`.
- **English and Turkish:** the language follows the browser and can be switched with a button. Seasons are picked automatically from today's month. Works at 390 px mobile width.

## How it works

### Grid model

The page contains a fixed model of an average day in each of the four seasons (24 hours, Europe/Istanbul time):

| Component | Model |
|---|---|
| Demand | Hourly profile per season, 30–54 GW |
| Solar | 28 GW installed. Sine curve between sunrise and sunset, each hour averaged over 6 sub-steps |
| Wind | Seasonal mean × (1 + 0.22·sin(2π(h−11)/24)) |
| Other renewables | Geothermal and biomass, flat 2.4 GW |
| Hydro | Follows net load: weight = (residual / mean residual)^1.6, scaled to the seasonal mean |
| Coal | clamp(0.6·F, 10, 15.5) GW, where F is the remaining fossil load |
| Gas | max(1.5, F − coal) GW |

| Season | Solar peak CF | Sunrise–sunset | Wind mean (GW) | Hydro mean (GW) |
|---|---|---|---|---|
| Winter | 0.36 | 07:36–17:00 | 5.0 | 6.5 |
| Spring | 0.62 | 06:18–19:18 | 4.2 | 10.0 |
| Summer | 0.66 | 05:36–20:12 | 5.2 | 6.0 |
| Autumn | 0.50 | 07:00–18:24 | 4.0 | 4.2 |

**Emission factors (gCO₂e/kWh):** coal 980, gas 420, other 200, solar 40, hydro 24, wind 12.

**Intensity** = total emissions / total generation, interpolated linearly between hour midpoints. The model's annual average is **426.9 g CO₂e/kWh** with a **32.2 % coal share**. The page logs this check to the console on load.

### Optimisation

For each appliance, every start time in the allowed window is tried in 15-minute steps. CO₂ and cost are integrated over the run in 5-minute steps. Win-win keeps only starts that are no worse than the usual time on both CO₂ and cost, and picks the smallest `co2/co2_usual + tl/tl_usual`. The yearly value is the difference per run × runs per week × 52.

### Tariff

Three-time tariff (editable): day 06–17 = 3.00 TL/kWh, peak 17–22 = 4.50, night 22–06 = 1.85. Single-rate option: 2.95.

## Sources

- Ember, *Türkiye Electricity Outlook 2026*: generation mix and coal share
- Ministry of Energy and Natural Resources (ETKB), 2025 installed capacity data
- TEİAŞ: hourly load data (demand profile shape)
- EPDK: ~44.2 million electricity subscribers (households)
- IPCC AR5: life-cycle emission factors

## Limitations

- The grid model is a **typical day per season**, not live data. Upload a CSV to use real hourly values.
- It uses **average** intensity. The plant that actually responds to one extra kWh (the marginal plant) is usually gas, so real savings may be smaller.
- Tariff values are estimates. Edit them to match your bill.
- Car-km (0.17 kg CO₂/km) and tree (~21 kg CO₂/tree/year) equivalents are rough.

## Run locally

Open `index.html` in a browser. Nothing else is needed.

### Tests (optional)

```bash
npm install
# Windows PowerShell: $env:PLAYWRIGHT_BROWSERS_PATH=0 ; macOS/Linux: export PLAYWRIGHT_BROWSERS_PATH=0
npx playwright install chromium
npm test
```

`tests/run.mjs` runs 24 headless checks: no console errors, KPIs in all three modes, the winter washing machine moving to midday, language and season switching, adding and removing appliances, input focus while typing, CSV upload, .ics download, the share link, localStorage, and layout at 1280 px and 390 px. It also refreshes the screenshots in `screenshots/`. To test the deployed site instead of the local file, set `CLEANHOUR_URL=https://ahmetinho61.github.io/cleanhour/` before `npm test`.

## License

[MIT](LICENSE)
