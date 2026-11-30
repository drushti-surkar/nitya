// Turns one spoken setup sentence into dose fields. Runs fully in the browser.
// "Papa, metformin 500, morning and night, after food"
//   -> { person: "Papa", med: "Metformin", strength: 500, unit: "mg", times: ["08:00","21:00"], food: "after" }
(function () {
  const DIGITS = { "०": 0, "१": 1, "२": 2, "३": 3, "४": 4, "५": 5, "६": 6, "७": 7, "८": 8, "९": 9,
    "૦": 0, "૧": 1, "૨": 2, "૩": 3, "૪": 4, "૫": 5, "૬": 6, "૭": 7, "૮": 8, "૯": 9 };

  const WORD_NUMS = { "five hundred": 500, "two fifty": 250, "two hundred fifty": 250, "one thousand": 1000, "thousand": 1000,
    "eight fifty": 850, "seventy five": 75, "one fifty": 150, "hundred": 100, "forty": 40, "fifty": 50, "twenty": 20, "ten": 10, "five": 5 };

  const RELATIONS = ["papa", "pappa", "dad", "daddy", "father", "baba", "बाबा", "पापा", "पप्पा", "mummy", "mumma", "mom", "mother", "maa",
    "मम्मी", "माँ", "मां", "aai", "आई", "aaji", "ajji", "आजी", "ajoba", "आजोबा", "dadi", "दादी", "dada", "दादा", "nani", "नानी", "nana",
    "नाना", "ba", "બા", "bapuji", "બાપુજી", "પપ્પા", "મમ્મી", "amma", "appa", "grandma", "grandpa", "kaka", "kaki", "mami", "mama"];

  const TIME_WORDS = [
    { t: "08:00", w: ["morning", "breakfast", "subah", "सुबह", "sakali", "सकाळी", "savare", "સવારે", "nashta", "नाश्ता"] },
    { t: "14:00", w: ["afternoon", "lunch", "dopahar", "दोपहर", "dupari", "दुपारी", "bapore", "બપોરે"] },
    { t: "18:00", w: ["evening", "shaam", "sham", "शाम", "sandhyakali", "संध्याकाळी", "saanje", "sanje", "સાંજે"] },
    { t: "21:00", w: ["night", "dinner", "bedtime", "raat", "रात", "ratri", "raatri", "रात्री", "रात्रि", "raate", "રાત્રે", "रातको"] },
  ];

  const FREQ = [
    { times: ["08:00", "14:00", "21:00"], w: ["thrice", "three times", "3 times", "teen baar", "तीन बार", "तीन वेळा", "teen vela", "tran vaar", "ત્રણ વાર"] },
    { times: ["08:00", "21:00"], w: ["twice", "two times", "2 times", "do baar", "दो बार", "don vela", "दोन वेळा", "be vaar", "બે વાર"] },
    { times: ["08:00"], w: ["once", "one time", "1 time", "ek baar", "एक बार", "ekda", "एकदा", "ek vaar", "એક વાર"] },
  ];

  const FOOD = [
    { v: "before", w: ["before food", "before meal", "before eating", "before breakfast", "before lunch", "before dinner", "empty stomach",
      "khali pet", "खाली पेट", "khane se pehle", "खाने से पहले", "jevanapurvi", "जेवणापूर्वी", "jevnapurvi", "जेवणाआधी", "jamya pehla", "જમ્યા પહેલા", "જમતા પહેલા"] },
    { v: "with", w: ["with food", "with meal", "with breakfast", "with dinner", "khane ke saath", "खाने के साथ", "जेवणासोबत", "જમવા સાથે"] },
    { v: "after", w: ["after food", "after meal", "after eating", "after breakfast", "after lunch", "after dinner", "khane ke baad", "खाने के बाद",
      "jevan zalyavar", "जेवणानंतर", "jevnanantar", "jevananantar", "जेवण झाल्यावर", "jamya pachhi", "jamya pachi", "જમ્યા પછી", "જમ્યા બાદ"] },
    { v: "any", w: ["any time", "anytime", "doesn't matter", "does not matter", "no food rule", "kabhi bhi", "कभी भी"] },
  ];

  function normalise(text) {
    let t = " " + String(text || "").toLowerCase() + " ";
    t = t.replace(/[०-९૦-૯]/g, (d) => DIGITS[d]);
    t = t.replace(/[,!?;:"“”'’()।]/g, " ").replace(/\s+/g, " ");
    for (const [w, n] of Object.entries(WORD_NUMS)) t = t.replace(new RegExp(" " + w + " (mg|milligram)", "g"), " " + n + " mg ");
    return t;
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }

  function findMed(t) {
    const tokens = t.trim().split(" ").filter(Boolean);
    let best = null;
    for (const tok of tokens) {
      const clean = tok.replace(/[^a-zऀ-ॿ઀-૿]/g, "");
      if (clean.length < 3) continue;
      for (const med of window.MEDS) for (const alias of med.aliases) {
        const dist = lev(clean, alias);
        const allowed = alias.length >= 7 ? 2 : alias.length >= 5 ? 1 : 0;
        if (dist <= allowed && (!best || dist < best.dist)) best = { med, dist, heard: clean };
      }
    }
    return best;
  }

  function hasWord(t, w) {
    return t.includes(" " + w + " ");
  }

  function parse(text, onlyField) {
    const out = {};
    let t = normalise(text);

    // Clock times: "8 am", "9:30 pm", "8 baje", "८ वाजता", "8 વાગ્યે"
    const times = new Set();
    t = t.replace(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a m|p m|baje|बजे|वाजता|वाजे|વાગ્યે|vajta|vage|o clock|oclock)(?=\s)/g, (_, h, m, suf) => {
      let hour = parseInt(h, 10);
      const min = m ? parseInt(m, 10) : 0;
      if (/^p/.test(suf) && hour < 12) hour += 12;
      if (/^a/.test(suf) && hour === 12) hour = 0;
      if (!/^[ap]/.test(suf) && hour >= 1 && hour <= 6) hour += 12; // "8 baje" = morning, "4 baje" = afternoon
      if (hour < 24 && min < 60) times.add(String(hour).padStart(2, "0") + ":" + String(min).padStart(2, "0"));
      return " ";
    });

    for (const f of FREQ) {
      for (const w of f.w) if (t.includes(" " + w + " ")) { out._freq = f.times; t = t.replace(" " + w + " ", " "); }
      if (out._freq) break;
    }

    for (const tw of TIME_WORDS) if (tw.w.some((w) => hasWord(t, w))) times.add(tw.t);
    if (!times.size && out._freq) out._freq.forEach((x) => times.add(x));
    if (times.size) out.times = [...times].sort();
    delete out._freq;

    for (const f of FOOD) if (f.w.some((w) => t.includes(" " + w + " ") || t.includes(" " + w))) { out.food = f.v; break; }
    if (!out.food && onlyField === "food") {
      if (/\b(after|baad|nantar|pachhi|पछी|नंतर|बाद)\b|बाद|नंतर|પછી/.test(t)) out.food = "after";
      else if (/\b(before|pehle|aadhi|purvi)\b|पहले|आधी|पूर्वी|પહેલા/.test(t)) out.food = "before";
      else if (/\b(with|saath)\b|साथ|सोबत|સાથે/.test(t)) out.food = "with";
      else if (/\b(any|matter|nahi)\b/.test(t)) out.food = "any";
    }

    const m = findMed(t);
    if (m) { out.med = m.med.name; out.unit = m.med.unit; out.medExact = m.dist === 0; out.medHeard = m.heard; }

    // Strength: a number with a unit first, otherwise a plain number.
    const withUnit = t.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|microgram|milligram|ml|एमजी|मिलीग्राम|મિગ્રા|એમજી)(?=\s)/);
    if (withUnit) {
      out.strength = parseFloat(withUnit[1]);
      if (/mcg|micro/.test(withUnit[2])) out.unit = "mcg";
    } else {
      const plain = t.match(/(?:^|\s)(\d+(?:\.\d+)?)(?=\s)/);
      if (plain) out.strength = parseFloat(plain[1]);
    }

    // Person: a relation word, or the words before the first comma.
    const rel = RELATIONS.find((r) => hasWord(t, r));
    if (rel) out.person = cap(rel);
    else {
      const first = String(text || "").split(/[,،]/)[0].trim();
      if (String(text).includes(",") && first && first.split(/\s+/).length <= 3 && !findMed(normalise(first)) && !/\d/.test(first)) out.person = cap(first);
    }

    if (onlyField === "person" && !out.person && String(text).trim()) out.person = cap(String(text).trim().split(/\s+/).slice(0, 3).join(" "));
    if (onlyField === "med" && !out.med && String(text).trim()) {
      out.med = cap(String(text).trim().split(/\s+/)[0]);
      out.unit = "mg"; out.medExact = false; out.medHeard = out.med.toLowerCase(); out.medUnknown = true;
    }
    return out;
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function fmtTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const ap = h >= 12 ? "PM" : "AM";
    const hr = h % 12 === 0 ? 12 : h % 12;
    return hr + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }

  const FOOD_TEXT = { before: "before food", after: "after food", with: "with food", any: "food doesn't matter" };

  function spell(word) { return word.toUpperCase().split("").filter((c) => /[A-Z]/.test(c)).join("-"); }

  function isUnusual(d) {
    const med = window.MEDS.find((x) => x.name === d.med);
    const reasons = [];
    if (med && d.strength > med.max) reasons.push(`${d.strength} ${d.unit} is higher than the usual single dose of ${med.name} (up to ${med.max} ${med.unit})`);
    if (d.times && d.times.length > 3) reasons.push(`${d.times.length} times a day is more than usual`);
    return reasons;
  }

  window.DoseParser = { parse, fmtTime, FOOD_TEXT, spell, isUnusual, findMed: (t) => findMed(normalise(t)) };
})();
