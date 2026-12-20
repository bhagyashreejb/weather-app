# SKYCRED · Weather

> Check the sky's credit score before you step out.

A single-page, CRED-styled weather lookup. Type a city (or tap one of ten popular
cities) and get current conditions on a dark "credit card" with a plain-language
weather mood — no forecast, no radar, no ads.

**Live:** https://skycred-weather-one.vercel.app

---

## What it does

- **One search, one answer.** Current temperature, feels-like, condition, humidity,
  wind, UV and local time for any city worldwide.
- **A human verdict.** A `getMood(tempC, humidity, windKph)` function turns the raw
  numbers into one of eight moods with a one-line "what to wear" line.
- **A developer view.** The full WeatherAPI response is shown below the card as
  formatted or minified JSON, with one-click copy.
- **Zero infrastructure.** Static HTML/CSS/JS, no framework, no build step, no backend,
  no storage.

## Stack

| Layer | Choice |
| --- | --- |
| Markup | `index.html` |
| Styles | `css/styles.css` (custom properties, no framework) |
| Behaviour | `js/app.js` (vanilla ES5-compatible JS) |
| Config | `js/config.js` (public WeatherAPI key) |
| Data | [WeatherAPI.com](https://www.weatherapi.com/) `current.json` |
| Host | Vercel static deployment |

## Run locally

No build step. Serve the folder over HTTP so the browser can call the API:

```bash
# any static server works
npx serve .
# or
python -m http.server 5173
```

Then open <http://localhost:5173>.

## Configuration

The WeatherAPI key is a **public client-side key** — a static page has no way to hide
it. It lives in `js/config.js`:

```js
window.SKYCRED_CONFIG = { WEATHER_API_KEY: '...' };
```

For local tooling, the same value is mirrored in `.env` (`WEATHER_API_KEY`), which is
git-ignored. Copy `.env.example` → `.env` and fill in your own values; use your own
free key for a rebuild.

## Behaviour spec (as built)

**Search**

- Enter in the input or the Search button both submit the form.
- Input is trimmed; an empty query does nothing at all (no error shown).
- A typed search clears any active city chip.
- Ten chips, in order: Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Kolkata, Pune,
  Ahmedabad, New York, London. Tapping one fills the input, marks it active and fetches.
- On load, Mumbai is fetched and its chip is active.

**Card**

- City, `region, country` (blank parts skipped), `Local time: YYYY-MM-DD HH:mm` in the
  city's own timezone, and the API condition icon.
- Temperature rounded to a whole °C, condition text, `Feels like N°C` (rounded).
- Mood pill: emoji, label, advice.
- Stat tiles: Humidity (%), Wind (kph, unrounded), UV Index (raw).

**Mood rules** — first match wins, evaluated on the unrounded `temp_c`:

| # | Rule | Mood | Advice |
| --- | --- | --- | --- |
| 1 | temp ≥ 36 | 🔥 Scorching Mode | Blazing hot — hydrate and stay indoors. |
| 2 | temp ≤ 8 | 🥶 Freeze Frame | Bone-chilling cold — bundle up tight. |
| 3 | 20–28 and humidity < 60 and wind < 15 | 😎 Blissful & Breezy | Textbook perfect weather — go outside. |
| 4 | humidity ≥ 80 | 💦 Sticky Situation | Heavy, humid air — expect some sweat. |
| 5 | wind ≥ 30 | 🌪️ Wild & Windy | Strong gusts — hold onto your hat. |
| 6 | temp > 28 | ☀️ Warm & Sunny | Pleasant warmth, light layers work. |
| 7 | temp < 20 | 🧥 Cool & Crisp | A light jacket will serve you well. |
| 8 | anything else | 🙂 Mild Mood | Nothing extreme — a balanced day ahead. |

**States**

- *Loading*: spinner + "Fetching weather for {city}…", card and JSON hidden.
- *Success*: card animates in, JSON tabs appear, status hidden.
- *API error*: the API's own message in red, spinner hidden, no retry button.
- *Network error*: "Network error — could not reach the weather service."

## Known limitations (v1)

- The Search button is never disabled, so rapid taps can race; the last response wins.
- A non-JSON response (CDN error page) surfaces as a network error.
- No forecasts, alerts, geolocation, saved cities, unit switching or air quality.
- No analytics — the success metrics in the brief are proposed, not measured.

## Deploy

Static deploy, no build:

```bash
vercel --prod
```

Or push to `main` and let the Vercel project build from the repo root.

## Attribution

Weather data by [WeatherAPI.com](https://www.weatherapi.com/).
Not a real credit score, just vibes.
