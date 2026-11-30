# Nitya

**Voice-first medicine check-ins for older family members.** *Nitya* means “daily” in Sanskrit: one short call, every day.

A son or daughter sets up a dose by saying it:

> “Papa, metformin 500, morning and night, after food.”

Nitya reads it back in a fixed format and saves it only after a spoken **yes**. At each dose time it calls the elder in their own language and asks if they took it:

| Language | What the elder hears | They answer |
|---|---|---|
| English | “Papa, did you take your Metformin?” | yes / no |
| Hindi | “पापा, क्या आपने Metformin ली?” | हाँ / नहीं |
| Marathi | “पापा, Metformin घेतली का?” | हो / नाही |
| Gujarati | “પપ્પા, તમે Metformin લીધી?” | હા / ના |

The family sees a daily summary, and gets an alert when a dose is not taken, not answered, or the answer is unclear.

Built for the Wispr × Scaler Round 2 by Team dataanalysers.

---

## Run it

### Docker Compose (no keys, no `.env` needed)

```bash
docker compose up --build
```

Open <http://localhost:8080> in **Chrome or Edge** and allow the microphone.

### Without Docker

```bash
cd public && python3 -m http.server 8080
```

## How it works

```
Family speaks ──▶ Parse ──▶ Ask for missing fields ──▶ Read back ──▶ Spoken "yes" saves
                                                                          │
Elder: phone rings at dose time ──▶ "did you take it?" ──▶ yes / no / unclear
   │                                                                      │
   └── no answer: retry (10 min, or 1 min in demo mode) ──▶ missed ──▶ family alert + daily summary
```

### Safety rules (read back, never guess)

1. **Every field is required.** Person, medicine, strength, times and food timing. Anything missing is asked for by voice.
2. **Medicine names are checked** against a list of common long-term medicines (`public/js/meds.js`). If the name is not an exact match, it is spelled back letter by letter.
3. **Fixed read-back format**: person, medicine, strength, times, food, spoken slowly and shown as a card.
4. **Only a spoken yes saves** (“yes”, “haan”, “ho”, “હા”…). Anything else asks again, then stops without saving.
5. **Unusual doses need a second yes**: a strength above the usual single dose, or more than three times a day.
6. **No medical advice.** Nitya only reminds and reports. It never changes a dose.

## Project layout

```
public/
  index.html        UI: set up, medicines, today, settings, call screen
  css/styles.css
  js/meds.js        medicine list used to check names and unusual doses
  js/i18n.js        call scripts and yes/no words per language
  js/parser.js      turns a spoken sentence into dose fields (runs in the browser)
  js/app.js         voice setup, read-back, scheduler, call flow, summary
Dockerfile          nginx serving public/
docker-compose.yml
.env.example
```

## Tech and dependencies

| Layer | Prototype (this repo) | Next round |
|---|---|---|
| Speech to text | Browser Web Speech API (`en-IN`, `hi-IN`, `mr-IN`, `gu-IN`) | Sarvam speech-to-text, for more accents and noisy phone lines |
| Voice | Browser `speechSynthesis` | Sarvam Bulbul, natural Indian-language voices |
| Dose parsing | Rules + medicine list, on device | Same rules, more phrasings |
| The call | Rings in the open browser tab | Real outbound calls via Exotel or Twilio |
| Storage | `localStorage` in the browser | Server database per family |

**Environment variables:** none are required. `.env.example` lists the optional `PORT` (default 8080).

## Known limits of the prototype

- The call rings only while the Nitya tab is open. Real phone calls come next.
- Voice input works in Chrome and Edge. Other browsers can type and use the buttons.
- Voices for Marathi and Gujarati depend on the voices installed on the device. Without a Marathi voice, the Hindi voice reads the Devanagari text.
- Data stays in one browser. There is no login and nothing is sent to a server.

## License

MIT
