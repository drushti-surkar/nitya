// What the elder hears on the call, and the words we accept as yes / no.
// Add a language by adding one entry here.
window.LANGS = {
  "en-IN": {
    label: "English",
    hello: "Hello {name}.",
    ask: "{name}, did you take your {med}?",
    thanks: "Thank you. Take care.",
    remind: "Please take your {med} now. I will let your family know.",
    unclear: "Sorry, please say yes or no.",
    noted: "Okay, I have told your family.",
    yes: ["yes", "yeah", "yep", "yup", "taken", "done", "i did", "i have", "took it", "ok", "okay", "correct", "right", "save", "sahi"],
    no: ["no", "not", "nope", "didn't", "did not", "forgot", "haven't", "not yet"],
  },
  "hi-IN": {
    label: "हिन्दी · Hindi",
    hello: "नमस्ते {name}।",
    ask: "{name}, क्या आपने {med} ली?",
    thanks: "धन्यवाद। अपना ध्यान रखिए।",
    remind: "कृपया अभी {med} ले लीजिए। मैं परिवार को बता दूँगा।",
    unclear: "माफ़ कीजिए, हाँ या नहीं बोलिए।",
    noted: "ठीक है, मैंने परिवार को बता दिया।",
    yes: ["हाँ", "हां", "हा", "जी", "ले ली", "ले लिया", "ली", "लिया", "haan", "han", "haa", "li", "liya", "le li"],
    no: ["नहीं", "नही", "ना", "भूल", "nahi", "nahin", "nai", "bhool"],
  },
  "mr-IN": {
    label: "मराठी · Marathi",
    hello: "नमस्कार {name}.",
    ask: "{name}, {med} घेतली का?",
    thanks: "धन्यवाद. काळजी घ्या.",
    remind: "कृपया आता {med} घ्या. मी घरच्यांना कळवतो.",
    unclear: "माफ करा, हो किंवा नाही सांगा.",
    noted: "ठीक आहे, मी घरच्यांना कळवले.",
    yes: ["हो", "होय", "घेतली", "घेतले", "घेतलं", "ho", "hoy", "ghetli", "ghetla", "ghetle"],
    no: ["नाही", "नाहि", "नको", "विसरलो", "विसरले", "nahi", "naahi", "nako", "visarlo"],
  },
  "gu-IN": {
    label: "ગુજરાતી · Gujarati",
    hello: "નમસ્તે {name}.",
    ask: "{name}, તમે {med} લીધી?",
    thanks: "આભાર. ધ્યાન રાખજો.",
    remind: "કૃપા કરીને હમણાં {med} લો. હું પરિવારને જણાવીશ.",
    unclear: "માફ કરશો, હા કે ના બોલો.",
    noted: "બરાબર, મેં પરિવારને જણાવ્યું.",
    yes: ["હા", "હાં", "લીધી", "લીધું", "લીધી છે", "haa", "ha", "lidhi", "lidhu"],
    no: ["ના", "નથી", "નહીં", "ભૂલી", "na", "nathi", "nahi", "bhuli"],
  },
};

// When the elder says "no", Nitya asks why, so the family gets a reason they can act on.
window.WHY = {
  "en-IN": {
    ask: "Okay. Why not? Did the medicine run out, did you forget, or are you not feeling well?",
    out: "Okay. I will ask your family to bring more {med}.",
    forgot: "Please take it now. I will check again in a few minutes.",
    unwell: "Take care. I am telling your family right away. If it is serious, please call 108.",
  },
  "hi-IN": {
    ask: "ठीक है। क्यों नहीं ली? दवा खत्म हो गई, भूल गए, या तबीयत ठीक नहीं?",
    out: "ठीक है। मैं परिवार को {med} लाने को बोल दूँगा।",
    forgot: "कृपया अभी ले लीजिए। मैं थोड़ी देर में फिर पूछूँगा।",
    unwell: "अपना ध्यान रखिए। मैं अभी परिवार को बताता हूँ। ज़्यादा तकलीफ़ हो तो 108 पर फ़ोन कीजिए।",
  },
  "mr-IN": {
    ask: "ठीक आहे. का नाही घेतली? औषध संपले, विसरलात, की बरं वाटत नाही?",
    out: "ठीक आहे. मी घरच्यांना {med} आणायला सांगतो.",
    forgot: "कृपया आता घ्या. मी थोड्या वेळाने पुन्हा विचारतो.",
    unwell: "काळजी घ्या. मी आत्ता घरच्यांना कळवतो. जास्त त्रास असेल तर 108 ला फोन करा.",
  },
  "gu-IN": {
    ask: "બરાબર. કેમ ન લીધી? દવા ખતમ થઈ ગઈ, ભૂલી ગયા, કે તબિયત સારી નથી?",
    out: "બરાબર. હું પરિવારને {med} લાવવા કહીશ.",
    forgot: "કૃપા કરીને હમણાં લો. હું થોડી વારમાં ફરી પૂછીશ.",
    unwell: "ધ્યાન રાખજો. હું હમણાં પરિવારને જણાવું છું. વધુ તકલીફ હોય તો 108 પર ફોન કરો.",
  },
};

const REASON_WORDS = {
  unwell: ["unwell", "sick", "dizzy", "vomit", "side effect", "pain", "not feeling", "tabiyat", "tabiyet", "तबीयत", "तबियत", "chakkar", "चक्कर", "ulti", "उल्टी", "दर्द", "bara nahi", "बरं नाही", "बरे नाही", "त्रास", "તબિયત", "ચક્કર", "ઉલટી", "દુખાવો"],
  out: ["finished", "ran out", "run out", "over", "no stock", "khatam", "khatm", "खत्म", "ख़त्म", "संपली", "संपले", "संपलं", "sampli", "sampla", "ખતમ", "પૂરી થઈ", "nahi bachi", "नहीं बची"],
  forgot: ["forgot", "forget", "bhool", "bhul", "भूल", "विसर", "visar", "ભૂલ", "later", "baad mein", "बाद में", "नंतर"],
};

// Returns "unwell", "out", "forgot" or "other". Unwell is checked first because it is the most urgent.
window.classifyReason = function (alternatives) {
  const texts = alternatives.map((t) => " " + t.toLowerCase().replace(/[.,!?।]/g, " ") + " ");
  for (const reason of ["unwell", "out", "forgot"]) {
    if (texts.some((t) => REASON_WORDS[reason].some((w) => t.includes(w)))) return reason;
  }
  return "other";
};

window.REASON_TEXT = { out: "ran out", forgot: "forgot", unwell: "not feeling well", other: "no reason given" };

window.fill = function (template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ""));
};

// Returns "yes", "no" or "unclear". "No" words win, so "ghetli nahi" or "not taken" is a no.
window.classifyAnswer = function (alternatives, lang) {
  const texts = alternatives.map((t) => " " + t.toLowerCase().replace(/[.,!?।]/g, " ") + " ");
  // Short words must match whole; longer ones may match the start of a word ("nahin" for "nahi").
  const has = (words) => texts.some((t) => words.some((w) => t.includes(" " + w + " ") || (w.length > 2 && t.includes(" " + w))));
  const own = window.LANGS[lang] || window.LANGS["en-IN"];
  if (has(own.no)) return "no";
  if (has(own.yes)) return "yes";
  // The elder may answer in another language: check them all.
  const all = Object.values(window.LANGS);
  if (all.some((l) => has(l.no))) return "no";
  if (all.some((l) => has(l.yes))) return "yes";
  return "unclear";
};
