/* Standalone local PvP tracker window. */
(function () {
  "use strict";

  const hasValue = (value) => value !== null && value !== undefined && value !== "";

  function render(panel, i18n, snapshot) {
    const t = (key, fallback) => i18n?.t?.(`nativePvp.${key}`, fallback) ?? fallback;
    const events = Array.isArray(snapshot?.kda) ? snapshot.kda : [];
    const recaps = Array.isArray(snapshot?.deathRecaps) ? snapshot.deathRecaps : [];
    const byKind = (kind) => events.reduce((n, event) => n + (event?.kind === kind ? 1 : 0), 0);
    panel.querySelector(".bb-native-pvp-kills").textContent = String(Number(snapshot?.totals?.kills) || byKind("kill"));
    panel.querySelector(".bb-native-pvp-assists").textContent = String(Number(snapshot?.totals?.assists) || byKind("assist"));
    panel.querySelector(".bb-native-pvp-deaths").textContent = String(Number(snapshot?.totals?.deaths) || byKind("death"));

    const locale = i18n?.getLanguage?.() || "de";
    const abyss = panel.querySelector(".bb-native-pvp-abyss");
    const points = events.filter((event) => event?.kind === "points").at(-1);
    const hasWeek = hasValue(points?.week) && Number.isFinite(Number(points.week));
    const hasAmount = hasValue(points?.amount) && Number.isFinite(Number(points.amount));
    const hasLimit = hasValue(points?.limit) && Number.isFinite(Number(points.limit));
    if (points && (hasWeek || hasAmount)) {
      const amount = hasAmount ? ` · +${Number(points.amount).toLocaleString(locale)} AP` : "";
      const total = hasWeek ? Number(points.week).toLocaleString(locale) : "";
      const limit = hasLimit ? Number(points.limit).toLocaleString(locale) : "";
      abyss.textContent = total && limit
        ? `${t("weeklyAp", "Abyss points this week")}: ${total} / ${limit}${amount}`
        : `${t("points", "Abyss points")}${amount || ` · ${total} AP`}`;
      abyss.hidden = false;
    } else {
      abyss.hidden = true;
      abyss.textContent = "";
    }

    const eventRoot = panel.querySelector(".bb-native-pvp-events");
    eventRoot.replaceChildren();
    const latest = [...events].sort((a, b) => Number(b?.at || 0) - Number(a?.at || 0)).slice(0, 7);
    const eventLabel = (event) => {
      if (event.kind === "kill") return t("kill", "Kill");
      if (event.kind === "assist") return t("assist", "Assist");
      if (event.kind === "death") return t("death", "Death");
      if (event.kind === "points") return t("points", "AP");
      return t("zone", "Zone");
    };
    const eventDetail = (event) => {
      if (event.kind === "kill" || event.kind === "assist") return event.victim?.name || t("unknownPlayer", "Player not identified");
      if (event.kind === "death") {
        const recap = recaps.filter((item) => Number(item?.at) <= Number(event.at) + 1_000).at(-1);
        return recap?.killer?.name ? `${t("diedTo", "Defeated by")} ${recap.killer.name}` : t("youDied", "You were defeated");
      }
      if (event.kind === "zone") return event.abyss ? t("enteredAbyss", "Entered the Abyss") : t("leftAbyss", "Left the Abyss");
      if (event.kind === "points") {
        return hasValue(event.amount) && Number.isFinite(Number(event.amount)) && Number(event.amount) > 0
          ? `+${Number(event.amount).toLocaleString(locale)} AP`
          : hasValue(event.week) && Number.isFinite(Number(event.week)) ? `${Number(event.week).toLocaleString(locale)} AP` : t("pointsUpdated", "Abyss points updated");
      }
      return "";
    };
    for (const event of latest) {
      const row = document.createElement("div");
      row.className = "bb-native-pvp-event";
      row.dataset.kind = String(event?.kind || "");
      const kind = document.createElement("span");
      kind.className = "bb-native-pvp-event-kind";
      kind.textContent = eventLabel(event);
      const detail = document.createElement("span");
      detail.className = "bb-native-pvp-event-name";
      detail.textContent = eventDetail(event);
      const time = document.createElement("time");
      time.className = "bb-native-pvp-event-time";
      const at = Number(event?.at);
      time.textContent = Number.isFinite(at) && at > 0
        ? new Date(at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })
        : "";
      row.append(kind, detail, time);
      eventRoot.append(row);
    }

    const recapSection = panel.querySelector(".bb-native-pvp-recap");
    const recapBody = panel.querySelector(".bb-native-pvp-recap-body");
    const latestRecap = [...recaps].sort((a, b) => Number(b?.at || 0) - Number(a?.at || 0))[0];
    recapBody.replaceChildren();
    if (latestRecap?.killer?.name) {
      const line = document.createElement("div");
      const killer = document.createElement("strong");
      killer.textContent = `${t("diedTo", "Defeated by")} ${latestRecap.killer.name}`;
      line.append(killer);
      const damage = Number(latestRecap.damage);
      const hits = Number(latestRecap.hits);
      const dps = Number(latestRecap.dps);
      const stats = document.createElement("div");
      const pieces = [];
      if (hasValue(latestRecap.damage) && Number.isFinite(damage) && damage >= 0) pieces.push(`${damage.toLocaleString(locale)} ${t("damage", "damage")}`);
      if (hasValue(latestRecap.hits) && Number.isFinite(hits) && hits >= 0) pieces.push(`${hits} ${t("hits", "hits")}`);
      if (hasValue(latestRecap.dps) && Number.isFinite(dps) && dps >= 0) pieces.push(`${dps.toLocaleString(locale)} ${t("dps", "DPS")}`);
      stats.textContent = pieces.join(" · ");
      recapBody.append(line, stats);
      recapSection.hidden = false;
    } else {
      recapSection.hidden = true;
    }
    panel.querySelector(".bb-native-pvp-empty").hidden = events.length > 0 || recaps.length > 0;
  }

  function start(i18n) {
    if (window.__bbNativePvpWindowStarted) return;
    const panel = document.querySelector(".bb-native-pvp-panel");
    if (!panel) return;
    window.__bbNativePvpWindowStarted = true;
    panel.hidden = false;
    panel.classList.add("isStandalone");
    Promise.resolve(window.javaBridge?.toolWindowReady?.("pvp")).catch(() => {});
    let current = null;
    let busy = false;
    const refresh = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const snapshot = await window.javaBridge?.getNativeCombatSnapshot?.();
        if (snapshot) {
          current = snapshot;
          render(panel, i18n, snapshot);
        }
      } catch (error) {
        console.warn("Could not refresh the local PvP tracker", error);
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(refresh, 1500);
    const closeButton = panel.querySelector(".bb-native-pvp-close");
    closeButton?.addEventListener("click", () => window.javaBridge?.closeToolWindow?.());
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.javaBridge?.closeToolWindow?.();
    });
    i18n?.onChange?.(() => { if (current) render(panel, i18n, current); });
    window.addEventListener("pagehide", () => window.clearInterval(timer), { once: true });
    refresh();
  }

  window.BBNativePvpWindow = Object.freeze({ start });
})();
