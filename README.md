# Nitya

**Know if they took their medicine, and why not.** *Nitya* means “daily” in Sanskrit.

Nitya is not another medicine reminder. It calls an older parent at dose time, in **Hindi, Marathi, Gujarati or English**, asks if they took the dose and, if not, **asks why**: the medicine ran out, they forgot, or they feel unwell. The family gets the answer and the action to take, not a guess.

Theme: Healthcare access · Team dataanalysers · Wispr × Scaler Round 2

---

## 1. Problem

| Evidence | Source |
|---|---|
| 149 million Indians are aged 60+ (2022), rising to 347 million (20.8%) by 2050 | UNFPA & IIPS, India Ageing Report 2023 |
| 62% of Indians aged 60+ live with a chronic condition; 32.1% with two or more | LASI Wave 1 analysis (IIPS) |
| 315 million Indians have hypertension and 101 million have diabetes | ICMR-INDIAB, Lancet Diabetes & Endocrinology, 2023 |
| 55.6% of rural elders with both hypertension and diabetes are non-adherent | Rural Udupi study, 2023 (PMC10351531) |
| Forgetfulness is a leading reason for non-adherence | Chennai urban health centre study (66% non-adherent) |
| Rural elders: 50% own a mobile phone, 11% are digitally literate | DAHLIA study, rural Karnataka, 2022 |

Adult children often live in another city. Reminder apps tell the elder to take a pill; nobody tells the family **whether** it was taken or **why** it was skipped.

## 2. Solution, and why it is voice-first

Both ends of Nitya are spoken. Nobody types.

1. **The family sets up a dose by voice:** “Papa, metformin 500, morning and night, after food.”
2. **Strict read-back:** Nitya asks for anything missing, reads the dose back in a fixed format, and saves only on a spoken **yes**.
3. **The call:** at dose time the elder hears “Papa, did you take your metformin?” in their language and answers in one word: *haan*, *ho*, *હા* or *yes*.
4. **If not, why?** Nitya asks the reason and acts on it:

| Elder says | Nitya does | Family sees |
|---|---|---|
| “Dawa khatam ho gayi” / “औषध संपले” (ran out) | Tells them the family will bring more | **Refill needed** alert |
| “Bhool gaya” (forgot) | Asks them to take it now, calls again in 15 min | Forgot, re-checking |
| “Chakkar aa raha hai” (unwell) | Tells them to call 108 if serious | **Urgent: please call now** |
| No answer | Calls again, then marks missed | Missed-dose alert |

5. **For the family:** today’s status with the words heard on every call, a 7-day adherence %, refill and urgent counts, and a **7-day report for the doctor** (print or save as PDF).

### What makes Nitya different

| Typical medicine reminder | Nitya |
|---|---|
| The elder has to use an app | The elder only answers a call with one word |
| Reminds, never confirms | Confirms every dose: taken, not taken, unclear, no answer |
| “Not taken” is a dead end | Asks **why** and turns it into an action: refill, re-check, urgent call |
| Dose typed by anyone, unchecked | Strict voice read-back; unusual doses need a second yes |
| One language | Hindi, Marathi, Gujarati, English (one file to add more) |
| No record | 7-day adherence report for the doctor |

### Safety rules (read back, never guess)

1. Every field is required: person, medicine, strength, times, food timing. Missing fields are asked for by voice.
2. Medicine names are matched against a list of common long-term medicines and spelled back when not exact.
3. Fixed read-back format, spoken slowly and shown as a card.
4. Only a spoken yes saves. Anything else asks again, then stops without saving.
5. Unusual doses (above the usual single dose, or more than three times a day) need a second yes.
6. No medical advice. Nitya reminds and reports; it never changes a dose.

## 3. Working prototype

```bash
docker compose up --build
```

Open <http://localhost:8080> in Chrome or Edge and allow the microphone. **No API keys and no `.env` file are needed.** `.env.example` lists the only optional variable, `PORT`.

Without Docker: `cd public && python3 -m http.server 8080`.

Quick tour: **Settings → Load sample** adds three doses with a week of sample history. **Medicines → Call now** rings a call. **Today** shows the answers, reasons, adherence and the doctor report.

### What works today

- Voice setup with strict read-back and second confirmation for unusual doses
- Call screen in four languages, with yes / no / unclear detection
- “Why not?” follow-up with reason detection (ran out, forgot, unwell) and the matching family alert
- Retry on no answer, re-check after “forgot”, missed-dose alert
- Today view, 7-day adherence %, doctor report (print / PDF), WhatsApp-ready summary

### Project layout

```
public/
  index.html        set up, medicines, today + doctor report, settings, call screen
  css/styles.css
  js/meds.js        medicine list used to check names and unusual doses
  js/i18n.js        call scripts, yes/no words and "why not" reasons per language
  js/parser.js      turns a spoken sentence into dose fields, in the browser
  js/app.js         voice setup, read-back, scheduler, call flow, adherence, report
Dockerfile          nginx serving public/
docker-compose.yml
.env.example
```

## 4. Market

| | Size | Basis |
|---|---|---|
| TAM | ~93M elders on chronic care | 149M aged 60+ × 62.4% with a chronic condition |
| SAM | ~9M families | Our assumption: 1 in 10 of those families pays for elder care; to be tested |
| Year-one target | 10,000 families | Maharashtra and Gujarat, ₹199/month ≈ ₹2.4 crore a year |

**Go-to-market:** chemists and diabetologists hand a QR card at prescription or refill time; the WhatsApp summary brings in siblings; children living away pay; later, insurers and hospital chronic-care programmes that need adherence data. The refill alert also gives chemists a reason to recommend Nitya.

## 5. Third-party dependencies, cost and risk

| Dependency | Used for | Cost | Risk and fallback |
|---|---|---|---|
| Browser Web Speech API | Speech in and out today | Free | Chrome and Edge only; voices vary by device. Upgrade: Sarvam |
| Exotel / Twilio (next) | Real phone calls | ~₹0.5–1.5/min (published estimates) | Price, DLT and TRAI rules. Fallback: switch provider; in-browser call |
| Sarvam speech-to-text (next) | Indian-language speech on phone lines | ₹30 per audio hour | Accent errors. Fallback: word lists, re-ask, mark “unclear” |
| Sarvam Bulbul (next) | Natural Indian voices | ₹15–30 per 10k characters | Outage. Fallback: pre-recorded prompts |

Estimated cost per elder per month at two calls a day: **₹55–115** (calls ₹30–90, speech ~₹10, voice ~₹15), against a price of ₹199.

## 6. Future scope

1. **Real phone calls** through Exotel or Twilio, so any phone, including a feature phone, works.
2. **Refill loop:** “ran out” sends the prescription to the family’s chemist for delivery.
3. **IVR keypad fallback:** press 1 for yes, 2 for no, for noisy lines.
4. **More languages:** Tamil, Telugu, Kannada, Bengali; each is one entry in `i18n.js`.
5. **Doctor sharing:** send the 7-day report to the doctor before the visit.
6. **Pilot:** 50 families, four weeks, measuring confirmed doses, answered calls, reasons and alerts acted on.

## Known limits of the prototype

- The call rings in the open browser tab; real phone calls are the next step.
- Voice input needs Chrome or Edge. Other browsers can type and use buttons.
- Marathi and Gujarati voices depend on the voices installed on the device.
- Data stays in one browser; there is no login or server.

## License

MIT
