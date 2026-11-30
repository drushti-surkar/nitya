// Nitya prototype: voice setup with strict read-back, a call that rings in this tab, and a daily summary.
// Everything runs in the browser and is stored in localStorage.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.DoseParser;
  const KEY = "nitya.v1";

  // ---------- state ----------
  const defaults = () => ({ doses: [], log: {}, alerts: [], settings: { demo: true, maxAttempts: 2, elderLang: "hi-IN", setupLang: "en-IN" } });
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || defaults(); } catch { state = defaults(); }
  state.settings = Object.assign(defaults().settings, state.settings || {});
  state.alerts = state.alerts || [];
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const logKey = (doseId, time, day = dayKey()) => `${day}|${doseId}|${time}`;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- speech ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) $("#nomic").classList.remove("hidden");
  let voices = [];
  const loadVoices = () => { voices = "speechSynthesis" in window ? speechSynthesis.getVoices() : []; };
  loadVoices();
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = loadVoices;

  function pickVoice(lang) {
    const base = lang.split("-")[0];
    return voices.find((v) => v.lang === lang) || voices.find((v) => v.lang.replace("_", "-").startsWith(base)) ||
      (base === "mr" ? voices.find((v) => v.lang.startsWith("hi")) : null);
  }

  function speak(text, lang) {
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = 0.92;
      const v = pickVoice(lang); if (v) u.voice = v;
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      u.onend = finish; u.onerror = finish;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      setTimeout(finish, Math.max(3000, text.length * 120));
    });
  }

  let rec = null;
  let micOK = !!SR; // turns false if the microphone is blocked or missing; then we wait for typing and buttons
  function listen(lang, ms = 8000, onLive) {
    return new Promise((resolve) => {
      if (!SR || !micOK) return resolve(null);
      const r = new SR();
      rec = r;
      r.lang = lang; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
      let finals = [], interim = "", done = false;
      r.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finals = [...res].map((a) => a.transcript.trim());
          else interim = res[0].transcript;
        }
        onLive && onLive(finals[0] || interim);
      };
      const end = () => { if (done) return; done = true; clearTimeout(timer); resolve(finals.length ? finals : interim ? [interim] : []); };
      r.onend = end;
      r.onerror = (e) => {
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) {
          micOK = false;
          $("#nomic").textContent = "Microphone is blocked or missing. Allow it in the address bar and reload, or type and use the buttons.";
          $("#nomic").classList.remove("hidden");
        }
        end();
      };
      const timer = setTimeout(() => { try { r.stop(); } catch {} }, ms);
      try { r.start(); } catch { end(); }
    });
  }
  const stopListening = () => { try { rec && rec.abort(); } catch {} };

  // ---------- ringtone ----------
  let audio = null, ringTimer = null;
  document.addEventListener("click", () => { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } else if (audio.state === "suspended") audio.resume(); }, { capture: true });
  function ring() {
    stopRing();
    const beep = () => {
      if (!audio) return;
      [0, 0.45].forEach((offset) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = offset ? 480 : 440; o.type = "sine";
        g.gain.setValueAtTime(0.0001, audio.currentTime + offset);
        g.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + offset + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + offset + 0.4);
        o.connect(g).connect(audio.destination); o.start(audio.currentTime + offset); o.stop(audio.currentTime + offset + 0.42);
      });
    };
    beep(); ringTimer = setInterval(beep, 2000);
  }
  function stopRing() { clearInterval(ringTimer); ringTimer = null; }

  // ---------- views ----------
  $$(".tab").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
  function showView(name) {
    $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    if (name === "meds") renderMeds();
    if (name === "today") renderToday();
  }

  function showBanner(text, warn) {
    const b = $("#banner");
    b.textContent = text; b.classList.toggle("warn", !!warn); b.classList.remove("hidden");
    clearTimeout(showBanner.t); showBanner.t = setTimeout(() => b.classList.add("hidden"), 12000);
  }

  // ---------- settings ----------
  const elderSel = $("#elderLang");
  for (const [code, l] of Object.entries(window.LANGS)) elderSel.insertAdjacentHTML("beforeend", `<option value="${code}">${l.label}</option>`);
  elderSel.value = state.settings.elderLang;
  $("#setupLang").value = state.settings.setupLang;
  $("#demoMode").checked = state.settings.demo;
  $("#maxAttempts").value = String(state.settings.maxAttempts);
  elderSel.onchange = () => { state.settings.elderLang = elderSel.value; save(); };
  $("#setupLang").onchange = (e) => { state.settings.setupLang = e.target.value; save(); };
  $("#demoMode").onchange = (e) => { state.settings.demo = e.target.checked; save(); };
  $("#maxAttempts").onchange = (e) => { state.settings.maxAttempts = Number(e.target.value); save(); };
  $("#resetAll").onclick = () => { if (confirm("Clear all medicines and today’s log from this browser?")) { state = defaults(); save(); renderMeds(); renderToday(); showBanner("All data cleared."); } };
  $("#loadSample").onclick = () => {
    const created = Date.now() - 86400000;
    state.doses.push(
      { id: uid(), person: "Papa", med: "Metformin", strength: 500, unit: "mg", times: ["08:00", "21:00"], food: "after", lang: "hi-IN", created },
      { id: uid(), person: "Aai", med: "Amlodipine", strength: 5, unit: "mg", times: ["09:00"], food: "after", lang: "mr-IN", created },
      { id: uid(), person: "Ba", med: "Thyroxine", strength: 50, unit: "mcg", times: ["07:00"], food: "before", lang: "gu-IN", created },
    );
    seedHistory(); showView("meds"); showBanner("Sample medicines loaded. Press “Call now” on any time to try a call.");
  };

  // ---------- setup conversation ----------
  let draft = {}, busy = false, pending = null;
  const convo = $("#convo");

  function bubble(who, text) {
    convo.insertAdjacentHTML("beforeend", `<p class="b ${who}">${esc(text)}</p>`);
    convo.scrollTop = convo.scrollHeight;
  }
  async function appSays(text, spoken) { bubble("app", text); await speak(spoken || text, "en-IN"); }

  function setMic(mode, title, sub) {
    const card = $(".mic-card");
    card.classList.toggle("listening", mode === "listening");
    card.classList.toggle("busy", mode !== "idle");
    $("#micTitle").textContent = title || (mode === "idle" ? "Tap to speak" : mode === "listening" ? "Listening…" : "Speaking…");
    if (sub != null) $("#micSub").textContent = sub;
  }

  // Waits for a spoken answer, a typed answer, or a button press, whichever comes first.
  function getAnswer(lang) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (v) => { if (settled) return; settled = true; pending = null; stopListening(); setMic("busy", "Thinking…"); resolve(v); };
      pending = (text) => finish([text]);
      const typeMode = () => setMic("listening", "Type your answer", "Voice input is not available here. Type below.");
      if (SR && micOK) {
        setMic("listening", "Listening…", "Speak now, or type below.");
        listen(lang, 8000, (live) => { $("#micSub").textContent = live ? "“" + live + "”" : "Speak now, or type below."; })
          .then((alts) => { if (micOK) finish(alts || []); else if (!settled) typeMode(); });
      } else {
        typeMode();
      }
    });
  }

  const ORDER = ["person", "med", "strength", "times", "food"];
  const isMissing = (k) => (k === "times" ? !(draft.times && draft.times.length) : draft[k] == null);
  const QUESTIONS = {
    person: () => "Who is this medicine for?",
    med: () => "Which medicine? Please say the name.",
    strength: () => `How many ${draft.unit === "mcg" ? "micrograms" : "milligrams"} is one dose of ${draft.med || "this medicine"}?`,
    times: () => "At what times? For example: morning and night, or 8 AM.",
    food: () => "Before food, after food, or does food not matter?",
  };

  function merge(parsed, onlyMissing) {
    const medKeys = ["med", "unit", "medExact", "medHeard", "medUnknown"];
    for (const [k, v] of Object.entries(parsed)) {
      if (medKeys.includes(k) && k !== "med") continue;
      if (onlyMissing && !isMissing(k)) continue;
      draft[k] = v;
      if (k === "med") medKeys.forEach((mk) => { if (mk in parsed) draft[mk] = parsed[mk]; });
    }
    if (parsed.unit && draft.strength != null && !draft.med) draft.unit = parsed.unit;
    renderDraft();
  }

  function renderDraft(stateText, asking) {
    const show = {
      person: draft.person,
      med: draft.med ? draft.med + (draft.medExact === false ? " (check spelling)" : "") : null,
      strength: draft.strength != null ? `${draft.strength} ${draft.unit || "mg"}` : null,
      times: draft.times && draft.times.length ? draft.times.map(P.fmtTime).join(" · ") : null,
      food: draft.food ? P.FOOD_TEXT[draft.food] : null,
    };
    $$(".field").forEach((f) => {
      const k = f.dataset.f;
      f.querySelector("b").textContent = show[k] || "—";
      f.classList.toggle("ok", !!show[k]);
      f.classList.toggle("asking", asking === k);
    });
    if (stateText) $("#rbState").textContent = stateText;
  }

  async function fillMissing() {
    for (let guard = 0; guard < 8; guard++) {
      const field = ORDER.find(isMissing);
      if (!field) return true;
      let got = false;
      for (let tries = 0; tries < 2 && !got; tries++) {
        renderDraft("Asking for " + field, field);
        setMic("busy");
        await appSays(tries ? "Sorry, I didn’t get that. " + QUESTIONS[field]() : QUESTIONS[field]());
        const alts = await getAnswer(state.settings.setupLang);
        const text = (alts && alts[0]) || "";
        if (!text) continue;
        bubble("user", text);
        merge(P.parse(text, field), true);
        got = !isMissing(field);
      }
      if (!got) { await appSays("Let’s stop here. Tap the mic to start again."); renderDraft("Not saved"); return false; }
    }
    return !ORDER.some(isMissing);
  }

  async function yesNo() {
    for (let tries = 0; tries < 2; tries++) {
      $("#rbActions").classList.remove("hidden");
      const alts = await getAnswer(state.settings.setupLang);
      $("#rbActions").classList.add("hidden");
      if (alts && alts[0]) bubble("user", alts[0]);
      const r = window.classifyAnswer(alts || [], state.settings.setupLang);
      if (r !== "unclear") return r;
      if (tries === 0) await appSays("Please say yes to save, or no to change it.");
    }
    return "unclear";
  }

  async function readBackAndConfirm() {
    const d = draft;
    const times = d.times.map(P.fmtTime).join(" and ");
    const unitWord = d.unit === "mcg" ? "micrograms" : "milligrams";
    const medSpoken = d.medExact === false ? `${d.med}, spelled ${P.spell(d.med)}` : d.med;
    const shown = `${d.person}. ${d.med}${d.medExact === false ? " (" + P.spell(d.med) + ")" : ""}. ${d.strength} ${d.unit}. ${times}. ${cap(P.FOOD_TEXT[d.food])}.`;
    const spoken = `${d.person}. ${medSpoken}. ${d.strength} ${unitWord}. ${times}. ${P.FOOD_TEXT[d.food]}.`;
    renderDraft("Confirm by voice");
    setMic("busy");
    await appSays(shown + " Say yes to save, or no to change.", spoken + " Say yes to save, or no to change.");
    const a = await yesNo();
    if (a === "no") { await appSays("Okay, not saved. Tap the mic and say the dose again."); renderDraft("Not saved"); return false; }
    if (a !== "yes") { await appSays("I didn’t hear a yes, so nothing is saved. Tap the mic to try again."); renderDraft("Not saved"); return false; }

    const warnings = P.isUnusual(d);
    if (warnings.length) {
      renderDraft("Second confirmation needed");
      await appSays(`Please check: ${warnings.join(". ")}. Say yes again only if this is exactly what the doctor prescribed.`);
      const b = await yesNo();
      if (b !== "yes") { await appSays("Not saved. Please check the prescription and try again."); renderDraft("Not saved"); return false; }
    }

    const dose = { id: uid(), person: d.person, med: d.med, strength: d.strength, unit: d.unit || "mg", times: d.times, food: d.food, lang: state.settings.elderLang, created: Date.now() };
    state.doses.push(dose); save();
    renderDraft("Saved");
    await appSays(`Saved. ${d.person} will get a call at ${times} in ${window.LANGS[dose.lang].label.split(" · ").pop()}.`);
    return true;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  async function runSetup(initialText) {
    if (busy) return;
    busy = true;
    try {
      draft = {}; convo.innerHTML = ""; renderDraft("Listening");
      let text = initialText;
      if (text == null) {
        bubble("app", "Say the whole dose: who, medicine, strength, times, and food.");
        const alts = await getAnswer(state.settings.setupLang);
        text = (alts && alts[0]) || "";
      }
      if (!text) { await appSays("I didn’t catch that. Tap the mic and try again."); renderDraft("Waiting for you"); return; }
      bubble("user", text);
      merge(P.parse(text));
      if (await fillMissing()) await readBackAndConfirm();
    } finally {
      busy = false; pending = null; setMic("idle", null, "Nitya will ask for anything you leave out.");
      $("#rbActions").classList.add("hidden");
    }
  }

  $("#micBtn").onclick = () => {
    if (busy) { if (pending) { stopListening(); } return; }
    if (!SR || !micOK) { $("#typeInput").focus(); return; }
    runSetup();
  };
  $("#typeForm").onsubmit = (e) => {
    e.preventDefault();
    const v = $("#typeInput").value.trim();
    if (!v) return;
    $("#typeInput").value = "";
    if (pending) pending(v); else if (!busy) runSetup(v);
  };
  $("#rbYes").onclick = () => pending && pending("yes");
  $("#rbNo").onclick = () => pending && pending("no");

  // ---------- calls ----------
  let active = null;

  function startCall(dose, time, attempt) {
    if (active) return;
    const key = logKey(dose.id, time);
    active = { dose, time, attempt, key, answered: false };
    record(key, { status: "ringing", attempts: attempt });
    $("#callName").textContent = dose.person;
    $("#callAvatar").textContent = dose.person.charAt(0).toUpperCase();
    $("#callMed").textContent = `${dose.med} ${dose.strength} ${dose.unit} · ${P.fmtTime(time)}${attempt > 1 ? " · call " + attempt : ""}`;
    $("#callStatus").textContent = "Incoming call · Nitya";
    $("#callBubbles").innerHTML = "";
    $("#callRinging").classList.remove("hidden");
    $("#callManual").classList.add("hidden");
    $("#call").classList.remove("hidden");
    $("#call").classList.add("ringing");
    ring();
    active.timeout = setTimeout(() => endUnanswered("No answer"), (state.settings.demo ? 20 : 45) * 1000);
  }

  function callBubble(who, text) {
    $("#callBubbles").insertAdjacentHTML("beforeend", `<p class="b ${who}">${esc(text)}</p>`);
    const el = $("#callBubbles"); el.scrollTop = el.scrollHeight;
  }

  function closeCall(delay = 1800) {
    stopRing(); stopListening();
    setTimeout(() => { $("#call").classList.add("hidden"); $("#call").classList.remove("ringing"); active = null; renderToday(); renderMeds(); }, delay);
  }

  function endUnanswered(reason) {
    if (!active || active.answered) return;
    const { dose, time, attempt, key } = active;
    clearTimeout(active.timeout);
    const max = state.settings.maxAttempts;
    if (attempt >= max) {
      record(key, { status: "missed", attempts: attempt, nextRetry: null });
      alertFamily(`${dose.person} did not answer the ${P.fmtTime(time)} call for ${dose.med} (${attempt} ${attempt > 1 ? "calls" : "call"}).`);
    } else {
      const wait = state.settings.demo ? 60e3 : 600e3;
      record(key, { status: "noanswer", attempts: attempt, nextRetry: Date.now() + wait });
      showBanner(`${reason}. Nitya will call ${dose.person} again in ${state.settings.demo ? "1 minute" : "10 minutes"}.`);
    }
    $("#callStatus").textContent = reason;
    closeCall(900);
  }

  $("#declineBtn").onclick = () => endUnanswered("Call declined");
  $("#answerBtn").onclick = () => answerCall();
  let callPending = null;
  $$("#callManual [data-ans]").forEach((b) => (b.onclick = () => callPending && callPending(b.dataset.ans === "yes" ? "yes" : "no")));

  async function answerCall() {
    if (!active || active.answered) return;
    active.answered = true;
    clearTimeout(active.timeout);
    stopRing();
    $("#call").classList.remove("ringing");
    $("#callRinging").classList.add("hidden");
    $("#callStatus").textContent = "On call";
    const { dose, key } = active;
    const L = window.LANGS[dose.lang] || window.LANGS["en-IN"];
    const vars = { name: dose.person, med: dose.med };

    const q = fill(L.hello, vars) + " " + fill(L.ask, vars);
    callBubble("app", q);
    await speak(q, dose.lang);

    let result = "unclear", heard = "";
    for (let tries = 0; tries < 2; tries++) {
      let alts = null;
      if (SR && micOK) {
        $("#callStatus").textContent = "Listening…";
        alts = await listen(dose.lang, 7000, (live) => { $("#callStatus").textContent = live ? "“" + live + "”" : "Listening…"; });
      }
      if (!micOK) {
        $("#callManual").classList.remove("hidden");
        alts = await new Promise((res) => (callPending = (v) => res([v])));
        callPending = null;
        $("#callManual").classList.add("hidden");
      }
      heard = (alts && alts[0]) || "";
      if (heard) callBubble("user", heard);
      result = window.classifyAnswer(alts || [], dose.lang);
      if (result !== "unclear") break;
      if (tries === 0) { callBubble("app", L.unclear); await speak(L.unclear, dose.lang); }
    }

    $("#callStatus").textContent = "On call";
    if (result === "yes") {
      record(key, { status: "taken", heard });
      callBubble("app", L.thanks); await speak(L.thanks, dose.lang);
    } else if (result === "no") {
      // Ask why, so the family gets something they can act on.
      const W = window.WHY[dose.lang] || window.WHY["en-IN"];
      callBubble("app", W.ask); await speak(W.ask, dose.lang);
      let reason = "other", why = "";
      if (SR && micOK) {
        $("#callStatus").textContent = "Listening…";
        const alts = await listen(dose.lang, 8000, (live) => { $("#callStatus").textContent = live ? "“" + live + "”" : "Listening…"; });
        why = (alts && alts[0]) || "";
        if (why) callBubble("user", why);
        reason = window.classifyReason(alts || []);
      }
      const when = P.fmtTime(active.time);
      const reply = reason === "other" ? fill(L.remind, vars) : fill(W[reason], vars);
      callBubble("app", reply); await speak(reply, dose.lang);
      if (reason === "forgot") {
        const wait = state.settings.demo ? 60e3 : 900e3;
        record(key, { status: "recheck", heard, why, reason, nextRetry: Date.now() + wait });
        alertFamily(`${dose.person} forgot ${dose.med} (${when}). Nitya will check again in ${state.settings.demo ? "1 minute" : "15 minutes"}.`, "info");
      } else {
        record(key, { status: "nottaken", heard, why, reason });
        if (reason === "out") alertFamily(`Refill needed: ${dose.person} has run out of ${dose.med}. Missed the ${when} dose.`, "refill");
        else if (reason === "unwell") alertFamily(`Urgent: ${dose.person} skipped ${dose.med} (${when}) and is not feeling well. Please call now.`, "urgent");
        else alertFamily(`${dose.person} said they have not taken ${dose.med} (${when}).`);
      }
    } else {
      record(key, { status: "unclear", heard });
      callBubble("app", L.noted); await speak(L.noted, dose.lang);
      alertFamily(`${dose.person}’s answer for ${dose.med} (${P.fmtTime(active.time)}) was unclear. Please check.`);
    }
    $("#callStatus").textContent = "Call ended";
    closeCall();
  }

  function record(key, patch) {
    state.log[key] = Object.assign({}, state.log[key], patch, { at: Date.now() });
    save();
  }

  function alertFamily(text, kind = "alert") {
    state.alerts.unshift({ at: Date.now(), text, kind, day: dayKey() });
    state.alerts = state.alerts.slice(0, 50);
    save();
    showBanner("Family alert: " + text, true);
  }

  // ---------- scheduler ----------
  function tick() {
    const now = new Date();
    $("#clock").textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    if (active) return;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    for (const d of state.doses) {
      for (const t of d.times) {
        const e = state.log[logKey(d.id, t)];
        const due = toMin(t);
        if (!e) {
          const scheduledAt = startOfDay + due * 60000;
          if (nowMin >= due && nowMin < due + 30 && d.created < scheduledAt) return startCall(d, t, 1);
        } else if ((e.status === "noanswer" || e.status === "recheck") && e.nextRetry && Date.now() >= e.nextRetry) {
          return startCall(d, t, (e.attempts || 1) + 1);
        } else if (e.status === "ringing" && Date.now() - e.at > 120000) {
          record(logKey(d.id, t), { status: "noanswer", nextRetry: Date.now() }); // page was closed mid-call
        }
      }
    }
  }
  setInterval(tick, 10000);
  tick();

  // ---------- medicines view ----------
  function renderMeds() {
    const list = $("#medList");
    if (!state.doses.length) {
      list.innerHTML = `<div class="card empty"><h3>No medicines yet</h3><p class="hint">Set one up by voice, or load the sample in Settings.</p></div>`;
      return;
    }
    list.innerHTML = state.doses.map((d) => `
      <div class="card med">
        <div class="med-top"><p class="tag">${esc(d.person)} · ${esc((window.LANGS[d.lang] || {}).label || d.lang)}</p><button class="link" data-del="${d.id}">Delete</button></div>
        <h3>${esc(d.med)} <span class="soft">${d.strength} ${esc(d.unit)}</span></h3>
        <p class="hint">${esc(cap(P.FOOD_TEXT[d.food] || ""))}</p>
        <div class="times">${d.times.map((t) => {
          const e = state.log[logKey(d.id, t)];
          return `<div class="time"><b>${P.fmtTime(t)}</b><span class="chip ${e ? e.status : "pending"}">${statusText(e, t)}</span><button class="btn small k" data-call="${d.id}|${t}">Call now</button></div>`;
        }).join("")}</div>
      </div>`).join("");
    $$("[data-del]", list).forEach((b) => (b.onclick = () => {
      if (!confirm("Delete this medicine?")) return;
      state.doses = state.doses.filter((d) => d.id !== b.dataset.del); save(); renderMeds();
    }));
    $$("[data-call]", list).forEach((b) => (b.onclick = () => {
      const [id, t] = b.dataset.call.split("|");
      const d = state.doses.find((x) => x.id === id);
      const e = state.log[logKey(id, t)];
      const attempt = e && ["noanswer", "recheck"].includes(e.status) ? (e.attempts || 1) + 1 : 1;
      startCall(d, t, attempt);
    }));
  }

  const hhmm = (ms) => `${pad(new Date(ms).getHours())}:${pad(new Date(ms).getMinutes())}`;

  function statusText(e, t) {
    if (!e) return toMin(t) <= new Date().getHours() * 60 + new Date().getMinutes() ? "Not called" : "Upcoming";
    return {
      ringing: "Ringing",
      taken: "Taken",
      nottaken: "Not taken" + (e.reason && e.reason !== "other" ? " · " + window.REASON_TEXT[e.reason] : ""),
      recheck: "Forgot · checking again " + (e.nextRetry ? hhmm(e.nextRetry) : "soon"),
      unclear: "Unclear answer",
      noanswer: "No answer, retry at " + (e.nextRetry ? hhmm(e.nextRetry) : "soon"),
      missed: "Missed",
    }[e.status] || e.status;
  }

  // ---------- adherence data ----------
  const RESOLVED = ["taken", "nottaken", "missed", "unclear"];
  const lastDays = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; });

  function weekStats() {
    let taken = 0, resolved = 0, refills = 0, unwell = 0, missedCalls = 0;
    const days = lastDays(7).map(dayKey);
    for (const [k, e] of Object.entries(state.log)) {
      if (!days.includes(k.split("|")[0])) continue;
      if (RESOLVED.includes(e.status)) { resolved++; if (e.status === "taken") taken++; }
      if (e.reason === "out") refills++;
      if (e.reason === "unwell") unwell++;
      if (e.status === "missed") missedCalls++;
    }
    return { pct: resolved ? Math.round((taken / resolved) * 100) : null, taken, resolved, refills, unwell, missedCalls };
  }

  // Six days of sample history, so the weekly numbers and the doctor report have something to show.
  function seedHistory() {
    const pattern = ["taken", "taken", "taken", "missed", "taken", "nottaken", "taken", "taken", "unclear", "taken", "taken", "taken"];
    let i = 0;
    for (const d of lastDays(7).slice(0, 6)) {
      for (const dose of state.doses) for (const t of dose.times) {
        const k = logKey(dose.id, t, dayKey(d));
        if (state.log[k]) continue;
        const status = pattern[i++ % pattern.length];
        state.log[k] = { status, attempts: status === "missed" ? 2 : 1, at: d.getTime(), sample: true,
          reason: status === "nottaken" ? (i % 2 ? "out" : "forgot") : undefined };
      }
    }
    save();
  }

  // ---------- today view ----------
  function rowsToday() {
    const rows = [];
    for (const d of state.doses) for (const t of d.times) rows.push({ d, t, e: state.log[logKey(d.id, t)] });
    return rows.sort((a, b) => toMin(a.t) - toMin(b.t));
  }

  function summaryText() {
    const rows = rowsToday();
    if (!rows.length) return "No medicines set up yet.";
    const taken = rows.filter((r) => r.e && r.e.status === "taken").length;
    const w = weekStats();
    const lines = [`Nitya summary for ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}: ${taken} of ${rows.length} doses confirmed taken.`];
    for (const r of rows) {
      const who = `${r.d.person}, ${r.d.med} ${r.d.strength} ${r.d.unit} at ${P.fmtTime(r.t)}`;
      if (!r.e) continue;
      if (r.e.status === "nottaken" && r.e.reason === "out") lines.push(`Refill needed: ${who}. Medicine has run out.`);
      else if (r.e.status === "nottaken" && r.e.reason === "unwell") lines.push(`Urgent: ${who} was skipped because they are not feeling well.`);
      else if (r.e.status === "nottaken") lines.push(`Not taken: ${who}.`);
      if (r.e.status === "recheck") lines.push(`Forgot, checking again: ${who}.`);
      if (r.e.status === "missed") lines.push(`No answer after ${r.e.attempts} calls: ${who}.`);
      if (r.e.status === "unclear") lines.push(`Answer unclear: ${who}.`);
    }
    if (w.pct != null) lines.push(`Last 7 days: ${w.pct}% of doses confirmed taken.`);
    const upcoming = rows.filter((r) => !r.e && toMin(r.t) > new Date().getHours() * 60 + new Date().getMinutes()).length;
    if (upcoming) lines.push(`${upcoming} dose${upcoming > 1 ? "s" : ""} still to come today.`);
    return lines.join("\n");
  }

  function renderStats() {
    const w = weekStats();
    const rows = rowsToday();
    const takenToday = rows.filter((r) => r.e && r.e.status === "taken").length;
    $("#stats").innerHTML = `
      <div class="stat y"><b>${w.pct != null ? w.pct + "%" : "—"}</b><span>doses confirmed taken, last 7 days</span></div>
      <div class="stat"><b>${takenToday}/${rows.length}</b><span>taken today</span></div>
      <div class="stat"><b>${w.refills}</b><span>refills needed (“medicine ran out”)</span></div>
      <div class="stat d"><b>${w.unwell + w.missedCalls}</b><span>needs a call: unwell or missed</span></div>`;
  }

  function renderReport() {
    const days = lastDays(7);
    const sym = { taken: "Taken", nottaken: "No", missed: "Missed", unclear: "?", recheck: "Later", noanswer: "…", ringing: "…" };
    const head = days.map((d) => `<th>${d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}</th>`).join("");
    const body = [];
    for (const dose of state.doses) for (const t of dose.times) {
      let taken = 0, resolved = 0;
      const cells = days.map((d) => {
        const e = state.log[logKey(dose.id, t, dayKey(d))];
        if (e && RESOLVED.includes(e.status)) { resolved++; if (e.status === "taken") taken++; }
        const why = e && e.reason && e.reason !== "other" ? `<small>${window.REASON_TEXT[e.reason]}</small>` : "";
        return `<td class="c ${e ? e.status : "none"}">${e ? sym[e.status] || "—" : "—"}${why}</td>`;
      }).join("");
      body.push(`<tr><td class="who"><b>${esc(dose.person)}</b> · ${esc(dose.med)} ${dose.strength} ${esc(dose.unit)}<br><small>${P.fmtTime(t)}, ${esc(P.FOOD_TEXT[dose.food] || "")}</small></td>${cells}<td class="pct">${resolved ? Math.round((taken / resolved) * 100) + "%" : "—"}</td></tr>`);
    }
    $("#reportTable").innerHTML = `<table class="report"><tr><th>Medicine</th>${head}<th>Taken</th></tr>${body.join("")}</table>`;
    $("#reportNote").textContent = Object.values(state.log).some((e) => e.sample)
      ? "Includes sample history for the demo. Show this to the doctor at the next visit."
      : "Show this to the doctor at the next visit.";
  }

  function renderToday() {
    const rows = rowsToday();
    renderStats();
    renderReport();
    $("#summaryText").innerHTML = summaryText().split("\n").map((l, i) => i ? `<p>${esc(l)}</p>` : `<p class="lead">${esc(l)}</p>`).join("");
    $("#todayList").innerHTML = rows.length ? rows.map((r) => `
      <div class="trow">
        <b class="ttime">${P.fmtTime(r.t)}</b>
        <span>${esc(r.d.person)}</span>
        <span>${esc(r.d.med)} ${r.d.strength} ${esc(r.d.unit)}</span>
        <span class="chip ${r.e ? r.e.status : "pending"} ${r.e && r.e.reason ? "r-" + r.e.reason : ""}">${statusText(r.e, r.t)}</span>
        <span class="heard">${r.e && r.e.heard ? "Heard: “" + esc(r.e.heard) + (r.e.why ? " … " + esc(r.e.why) : "") + "”" : ""}</span>
      </div>`).join("") : "";
    const alerts = state.alerts.filter((a) => a.day === dayKey());
    if (alerts.length) $("#todayList").insertAdjacentHTML("beforeend", `<div class="card d alerts"><h3>Family alerts today</h3>${alerts.map((a) => `<p class="${a.kind || ""}">${new Date(a.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · ${esc(a.text)}</p>`).join("")}</div>`);
  }

  $("#readSummary").onclick = () => speak(summaryText().replace(/\n/g, " "), "en-IN");
  $("#copySummary").onclick = async () => {
    try { await navigator.clipboard.writeText(summaryText()); showBanner("Summary copied. Paste it into WhatsApp."); }
    catch { showBanner("Could not copy. Select the summary text and copy it.", true); }
  };
  $("#printReport").onclick = () => window.print();

  // Expose for quick testing in the console.
  window.Nitya = { state: () => state, startCall, parse: P.parse, seedHistory: () => { seedHistory(); renderToday(); } };
  window.__seedHistory = seedHistory;
  renderDraft();
  renderMeds();
  renderToday();
})();
