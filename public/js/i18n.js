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
