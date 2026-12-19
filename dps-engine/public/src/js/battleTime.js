// battleTime.js
const createBattleTimeUI = ({
  rootEl,
  tickSelector,
  ttkSelector,
  statusSelector,
  analysisSelector,
  getAnalysisText,
  graceMs,
  graceArmMs,
  idleMs = 60000,
  autoResetMs = 0,
  onAutoReset = null,
  visibleClass,
} = {}) => {
  if (!rootEl) return null;

  const tickEl = rootEl.querySelector(tickSelector);
  const ttkEl = ttkSelector ? rootEl.querySelector(ttkSelector) : null;
  const statusEl = statusSelector ? rootEl.querySelector(statusSelector) : null;
  const analysisEl = analysisSelector ? rootEl.querySelector(analysisSelector) : null;

  let lastBattleTimeMs = null;

  let currentState = "";

  let lastChangedAt = 0;

  let lastSeenAt = 0;

  let analysisTextProvider = getAnalysisText;
  let autoResetTimer = null;
  let fightObserved = false;

  const clearAutoReset = () => {
    if (autoResetTimer !== null) clearTimeout(autoResetTimer);
    autoResetTimer = null;
  };

  let activityAt = 0;
  if (autoResetMs > 0) {
    const refresh = () => {
      const savedSeconds = typeof localStorage !== "undefined" ? localStorage.getItem("bbResetSeconds") : null;
      if (savedSeconds !== null && savedSeconds !== "") {
        autoResetMs = Math.min(86400, Math.max(1, Math.round(Number(savedSeconds) || 90))) * 1000;
      }
      clearAutoReset();
      if (fightObserved) scheduleAutoReset();
    };
    refresh();
    window.addEventListener?.("storage", e => { if (e.key === "bbResetSeconds") refresh(); });
  }
  const scheduleAutoReset = () => {
    if (!fightObserved || !(autoResetMs > 0) || typeof onAutoReset !== "function" || autoResetTimer !== null) return;
    const elapsed = Math.max(0, performance.now() - activityAt);
    const delay = Math.max(0, autoResetMs - elapsed) + 250;
    autoResetTimer = setTimeout(() => {
      autoResetTimer = null;
      if (!fightObserved) return;
      if (performance.now() - activityAt < autoResetMs) return scheduleAutoReset();
      fightObserved = false;
      try { onAutoReset(); } catch (error) { console.warn("Automatic DPS reset failed", error); }
    }, delay);
  };

  const formatMMSS = (ms) => {
    const v = Math.max(0, Math.floor(Number(ms) || 0));
    const sec = Math.floor(v / 1000);
    // 0:15, 2:50, 12:04: minutes unpadded.
    const ss = String(sec % 60).padStart(2, "0");
    return `${Math.floor(sec / 60)}:${ss}`;
  };

  const setState = (state, now) => {
    const next = state || "";
    if (currentState === next) return;
    rootEl.classList.remove("state-fighting", "state-grace", "state-ended", "state-idle");
    if (state) rootEl.classList.add(state);
    currentState = next;
    if (next === "state-fighting") {
      fightObserved = true;
      scheduleAutoReset();
    } else if ((next === "state-ended" || next === "state-idle") && Number.isFinite(Number(now))) {
      scheduleAutoReset(Number(now));
    }
    // The page in combat (a fight running, or its grace before it ends):
    // the meter hides combat power and stills supporters' crowns then
    // (styles.css body.inCombat, core.js).
    // Only the meter's own window: Details and History run this page too,
    // with a timer of their own that isn't the fight's.
    const view = typeof window !== "undefined" ? window.__A2_VIEW__ : "";
    if (!view || view === "main") {
      document.body?.classList?.toggle("inCombat", state === "state-fighting" || state === "state-grace");
    }

    if (statusEl) statusEl.dataset.state = state || "";
    if (analysisEl) {
      const shouldShow =
        state === "state-grace" || state === "state-ended" || state === "state-idle";
      analysisEl.style.display = shouldShow ? "" : "none";
      if (shouldShow) {
        const text = analysisTextProvider ? analysisTextProvider() : "Analysing data...";
        analysisEl.textContent = text;
      }
    }
  };

  const setVisible = (visible) => {
    rootEl.classList.toggle(visibleClass, !!visible);
    if (!visible) {
      setState("");
    }
  };

  const reset = () => {
    clearAutoReset();
    fightObserved = false;
    lastBattleTimeMs = null;
    lastChangedAt = 0;
    lastSeenAt = 0;

    if (tickEl) tickEl.textContent = "0:00";
    setTtk(null);
    setState("");
  };

  // The estimated length of the whole fight, after the timer as "/2:50";
  // null hides it.
  const setTtk = (totalMs) => {
    if (!ttkEl) return;
    const text = Number.isFinite(totalMs) && totalMs > 0 ? `/${formatMMSS(totalMs)}` : "";
    if (ttkEl.textContent !== text) ttkEl.textContent = text;
  };

  const VISUAL_TICK_MS = 5000;

  // `capMs`: the Train time limit, when one is on: the timer never shows
  // more, and stops there.
  const update = (now, battleTimeMs, { capMs = 0 } = {}) => {
    lastSeenAt = now;

    const bt = Number(battleTimeMs);
    if (!Number.isFinite(bt)) return;
    if (bt !== lastBattleTimeMs && autoResetMs > 0) {
      activityAt = performance.now();
      fightObserved = true;
      scheduleAutoReset();
    }
    if (capMs > 0 && bt >= capMs) {
      lastBattleTimeMs = bt;
      lastChangedAt = now;
      const formatted = formatMMSS(capMs);
      if (tickEl && tickEl.textContent !== formatted) tickEl.textContent = formatted;
      fightObserved = true;
      setState("state-ended", now);
      return;
    }

    if (lastBattleTimeMs === null) {
      lastBattleTimeMs = bt;
      lastChangedAt = now;
      const formatted = formatMMSS(bt);
      if (tickEl && tickEl.textContent !== formatted) tickEl.textContent = formatted;
      setState("state-fighting", now);
      return;
    }

    if (bt !== lastBattleTimeMs) {
      lastBattleTimeMs = bt;
      lastChangedAt = now;
      const formatted = formatMMSS(bt);
      if (tickEl && tickEl.textContent !== formatted) tickEl.textContent = formatted;
      setState("state-fighting", now);
      return;
    }

    const frozenMs = Math.max(0, now - lastChangedAt);

    if (frozenMs >= idleMs) setState("state-idle", now);
    else if (frozenMs >= graceMs) setState("state-ended", now);
    else if (frozenMs >= graceArmMs) setState("state-grace", now);
    else {
      // Keep the timer visually ticking for at least VISUAL_TICK_MS
      // so the display doesn't appear frozen between damage hits
      if (frozenMs < VISUAL_TICK_MS) {
        const visualMs = capMs > 0 ? Math.min(bt + frozenMs, capMs) : bt + frozenMs;
        const formatted = formatMMSS(visualMs);
        if (tickEl && tickEl.textContent !== formatted) tickEl.textContent = formatted;
      }
      setState("state-fighting", now);
    }
  };

  const render = (now) => {
    if (lastBattleTimeMs === null) return;

    const frozenMs = Math.max(0, now - lastChangedAt);
    if (frozenMs >= idleMs) setState("state-idle", now);
    else if (frozenMs >= graceMs) setState("state-ended", now);
    else if (frozenMs >= graceArmMs) setState("state-grace", now);
    else {
      if (frozenMs < VISUAL_TICK_MS) {
        const visualMs = lastBattleTimeMs + frozenMs;
        const formatted = formatMMSS(visualMs);
        if (tickEl && tickEl.textContent !== formatted) tickEl.textContent = formatted;
      }
      setState("state-fighting", now);
    }
  };

  const getCombatTimeText = () => formatMMSS(lastBattleTimeMs ?? 0);

  const getState = () => currentState;
  const isEnded = () => currentState === "state-ended";

  const setAnalysisTextProvider = (provider) => {
    analysisTextProvider = provider;
    if (analysisEl) {
      const shouldShow =
        currentState === "state-grace" ||
        currentState === "state-ended" ||
        currentState === "state-idle";
      if (shouldShow) {
        const text = analysisTextProvider ? analysisTextProvider() : "Analysing data...";
        analysisEl.textContent = text;
      }
    }
  };

  return {
    setVisible,
    update,
    render,
    reset,
    getCombatTimeText,
    setTtk,
    getState,
    isEnded,
    setAnalysisTextProvider,
  };
};
