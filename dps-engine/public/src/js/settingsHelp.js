// Help in the Settings window: a question mark beside every setting that has
// an explanation, a line on what each page is for, a search over all pages,
// and a page with answers to common problems.
//
// Most explanations were there already, as tooltips (`title`) few people
// found. New ones are `help.tips.*`, by the setting's own label key.
(() => {
  if (typeof document === "undefined") return;
  const pane = document.querySelector(".settingsPane");
  const nav = document.querySelector(".settingsNav");
  if (!pane || !nav || window.A2_VIEW !== "settings") return;
  const ALWAYS_KEY = "bbAion.settings.help";
  const LABELS = ".settingsLabel, .settingsToggleLabel";
  const ROWS = ".settingsRow, .settingsToggle, .bbDesignAdjustRow, .bbDesignTargetRow, .dmgnumRow, label";
  // Label keys to the new explanations.
  const TIPS = {
    "settings.showDpsSuffix": "dpsSuffix", "settings.healAlert.enabled": "healAlert", "settings.healAlert.threshold": "healThreshold",
    "settings.showEditLayoutBtn": "layoutButton", "settings.language.label": "language", "settings.theme.label": "theme", "settings.meterLayout.label": "meterLayout",
    "settings.barGap.label": "barGap", "settings.bold.label": "bold", "bbDesign.imageFor": "imageFor", "bbDesign.crop": "crop", "bbDesign.zoom": "zoom",
    "bbDesign.rotation": "rotation", "bbDesign.overlay": "overlay", "settings.damageNumbers.enabled": "damageNumbers", "settings.keybind.reload": "keyReload",
    "settings.keybind.toggle": "keyToggle", "settings.keybind.lock": "keyLock", "settings.keybind.layout": "keyLayout", "help.location": "location",
  };
  // Common problems, and the setting that solves each.
  const ANSWERS = [["empty", "settings.device.label"], ["unknown", "settings.characterName"], ["clicks", "settings.showLockBtn"], ["gone", "settings.autoHideMeter"],
    ["small", "settings.bossNameSize.label"], ["fights", null], ["slow", "settings.updateRate.label"]];
  const t = (key) => window.i18n?.t?.(`help.${key}`, "") || "";
  const el = (tag, className = "", text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const words = (label) => (label.childNodes.length ? label.textContent : "").trim();
  const rowOf = (label) => label.closest(ROWS) || label.parentElement;
  const shown = (row) => getComputedStyle(row).display !== "none" && !row.hidden;
  const explain = (label) => {
    const own = TIPS[label.dataset.i18n];
    if (own) return t(`tips.${own}`);
    const row = rowOf(label);
    return label.title || label.dataset.helpText || row?.title || row?.dataset.helpText || row?.closest(".settingsRow")?.title || "";
  };

  let always = false;
  try { always = localStorage.getItem(ALWAYS_KEY) === "1"; } catch { /* off */ }
  let count = 0;
  const marks = new Map(); // label -> { button, text }

  const setOpen = (mark, open) => {
    mark.text.hidden = !open;
    mark.button.setAttribute("aria-expanded", String(open));
  };
  const decorate = () => {
    for (const label of pane.querySelectorAll(LABELS)) {
      if (marks.has(label) || label.closest(".bbDesignPreviewMeter,.settingsHelp") || !explain(label)) continue;
      const row = rowOf(label);
      // Not a <button>: a <label> passes every click to the first button or
      // field in it, so one before the switch would take the switch's clicks.
      const button = el("span", "settingsHelpButton", "?");
      button.setAttribute("role", "button");
      button.tabIndex = 0;
      const text = el("p", "settingsHelpText");
      text.id = `settingsHelp-${(count += 1)}`;
      button.setAttribute("aria-controls", text.id);
      const mark = { button, text, label, row };
      button.addEventListener("click", (event) => {
        // Inside a <label>, a click would also flip its switch.
        event.preventDefault();
        event.stopPropagation();
        setOpen(mark, text.hidden);
      });
      button.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(mark, text.hidden);
      });
      label.after(button);
      // A row in a row (a switch in its line): under the outer one.
      (row.closest(".settingsRow") || row).after(text);
      marks.set(label, mark);
      setOpen(mark, always);
    }
    write();
  };
  const write = () => {
    for (const mark of marks.values()) {
      mark.text.textContent = explain(mark.label);
      mark.button.setAttribute("aria-label", `${t("explain")}: ${words(mark.label)}`);
      const outer = mark.row.closest(".settingsRow") || mark.row;
      mark.text.classList.toggle("isGone", !shown(outer) || !shown(mark.row));
    }
  };

  // ── What each page is for ──
  const intros = [...pane.querySelectorAll(".settingsSection")].filter((s) => !["help", "bbDesign"].includes(s.dataset.section)).map((section) => {
    const line = el("p", "settingsIntro");
    section.querySelector(".settingsSectionTitle")?.after(line);
    return [section.dataset.section, line];
  });

  // ── Search over all pages ──
  const box = el("div", "settingsSearch");
  const input = document.createElement("input");
  input.type = "search";
  input.className = "settingsSearchInput";
  input.autocomplete = "off";
  input.spellcheck = false;
  const results = el("div", "settingsSearchResults");
  results.hidden = true;
  box.append(input, results);
  nav.prepend(box);
  const open = (label) => {
    const section = label.closest(".settingsSection");
    nav.querySelector(`.settingsNavItem[data-section="${section?.dataset.section}"]`)?.click();
    const tab = label.closest("[data-bb-design-pane]")?.dataset.bbDesignPane;
    if (tab) document.querySelector(`[data-bb-design-tab="${tab}"]`)?.click();
    const row = rowOf(label);
    row.scrollIntoView({ block: "center" });
    row.classList.remove("isFound");
    void row.offsetWidth;
    row.classList.add("isFound");
    const mark = marks.get(label);
    if (mark) setOpen(mark, true);
    (row.querySelector("input:not([disabled]),select,button") || mark?.button)?.focus({ preventScroll: true });
  };
  const fold = (text) => text.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const search = () => {
    const query = fold(input.value.trim());
    results.hidden = !query;
    // Out of the narrow page list, which cuts off what reaches beyond it.
    const at = input.getBoundingClientRect();
    Object.assign(results.style, { left: `${at.left}px`, top: `${at.bottom + 5}px` });
    if (!query) { results.replaceChildren(); return; }
    const seen = new Set();
    const found = [];
    for (const label of pane.querySelectorAll(LABELS)) {
      if (label.closest(".bbDesignPreviewMeter,.settingsHelp") || !shown(rowOf(label)) || !shown(rowOf(label).closest(".settingsRow") || label)) continue;
      const name = words(label);
      const page = label.closest(".settingsSection")?.dataset.section;
      if (!name || seen.has(page + name)) continue;
      const inName = fold(name).includes(query);
      if (!inName && !fold(explain(label)).includes(query)) continue;
      seen.add(page + name);
      found.push({ label, name, page, rank: inName ? 0 : 1 });
    }
    found.sort((a, b) => a.rank - b.rank);
    results.replaceChildren(...found.slice(0, 8).map((hit) => {
      const button = el("button", "settingsSearchHit");
      button.type = "button";
      button.append(el("strong", "", hit.name), el("small", "", nav.querySelector(`.settingsNavItem[data-section="${hit.page}"]`)?.textContent.trim() || ""));
      button.addEventListener("click", () => { input.value = ""; results.hidden = true; open(hit.label); });
      return button;
    }));
    if (!found.length) results.append(el("p", "settingsHelpText", t("nothing")));
  };
  input.addEventListener("input", search);
  box.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && input.value) { event.stopPropagation(); input.value = ""; search(); input.focus(); }
    const hits = [...results.querySelectorAll("button")];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && hits.length) {
      event.preventDefault();
      (hits[hits.indexOf(document.activeElement) + step] || input).focus();
    } else if (event.key === "Enter" && document.activeElement === input) hits[0]?.click();
  });

  // ── Answers ──
  const page = pane.querySelector(".settingsHelp");
  const labelOf = (key) => pane.querySelector(`[data-i18n="${key}"]`);
  const renderPage = () => {
    if (!page) return;
    const toggle = el("label", "settingsHelpAlways");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = always;
    check.addEventListener("change", () => {
      always = check.checked;
      try { localStorage.setItem(ALWAYS_KEY, always ? "1" : "0"); } catch { /* until closed */ }
      for (const mark of marks.values()) setOpen(mark, always);
    });
    toggle.append(check, el("span", "", t("always")));
    page.replaceChildren(el("h2", "settingsSectionTitle", t("title")), el("p", "settingsIntro", t("intro")), toggle, ...ANSWERS.map(([name, target]) => {
      const item = el("details", "settingsAnswer");
      item.append(el("summary", "", t(`answers.${name}.q`)), ...t(`answers.${name}.a`).split("\n").map((line) => el("p", "", line)));
      if (target && labelOf(target)) {
        const go = el("button", "settingsAction", t("goTo").replace("{name}", words(labelOf(target))));
        go.type = "button";
        go.addEventListener("click", () => open(labelOf(target)));
        item.append(go);
      }
      return item;
    }));
  };

  const render = () => {
    for (const [name, line] of intros) line.textContent = t(`pages.${name}`);
    input.placeholder = t("search");
    input.setAttribute("aria-label", t("search"));
    decorate();
    renderPage();
  };
  // Pages that build themselves later, and rows that come and go.
  let queued = 0;
  const later = () => { queued ||= requestAnimationFrame(() => { queued = 0; decorate(); }); };
  new MutationObserver((changes) => {
    if (changes.some((c) => ![...c.addedNodes, ...c.removedNodes].every((n) => n.nodeType !== 1 || n.matches?.(".settingsHelpText,.settingsHelpButton")))) later();
  }).observe(pane, { childList: true, subtree: true });
  document.addEventListener("settingsSectionShown", later);
  pane.addEventListener("change", later);
  window.i18n?.onChange?.(() => setTimeout(render));
  render();
})();
