// The fight report: what the details window shows for a fight, in tabs over
// the views that were there before (skills, timeline, compare), with an
// overview, the deaths, a comparison with earlier fights and own notes.
//
// details.js calls `update` whenever it has drawn a fight; the figures are
// worked out in fightReportModel.js. Choosing a part of the fight goes
// through the replay (fightReplay.js, setRange), which already draws every
// figure of the window for a cut of the fight.
(() => {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const R = window.bbFightReport;
  const TABS = ["overview", "skills", "timeline", "deaths", "compare"];
  const ICONS = { overview: "layout-dashboard", skills: "swords", timeline: "activity", deaths: "skull", compare: "git-compare" };
  const TAB_KEY = "bbAion.report.tab";
  const NOTES_KEY = "bbAion.report.notes.v1";
  const MAX_NOTED = 300;
  const PRESETS = { simple: ["hit", "dmg", "dmgpct", "crit", "avgdmg"], combat: ["hit", "dmg", "dmgpct", "crit", "back", "perfect", "double", "stagger", "avgdmg", "maxdmg"] };

  const T = (key, vars = {}) => String(window.i18n?.t?.(`report.${key}`, key) ?? key).replace(/\{(\w+)\}/g, (all, name) => (name in vars ? String(vars[name]) : all));
  const el = (tag, className = "", text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };
  const button = (className, text, onClick) => {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  };
  const icon = (name) => {
    const node = document.createElement("i");
    node.dataset.lucide = name;
    node.setAttribute("aria-hidden", "true");
    return node;
  };
  const drawIcons = () => { try { window.lucide?.createIcons?.(); } catch { /* the words stay */ } };
  const svg = (tag, attributes) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
    return node;
  };
  const clock = (ms) => {
    const s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const locale = () => window.i18n?.getLanguage?.() || "de";
  const whole = (v) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(v);
  const percent = (v, digits = 0) => (v === null || !Number.isFinite(v) ? "–" : `${new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v)} %`);

  const attach = (hooks) => {
    const { panel } = hooks;
    const header = panel?.querySelector(".detailsHeader");
    const body = panel?.querySelector(".detailsBody");
    if (!header || !body || !R) return null;
    const amount = (v) => (v === null || !Number.isFinite(v) ? "–" : hooks.amount(v));
    const rate = (v) => (v === null || !Number.isFinite(v) ? "–" : `${hooks.amount(v)}/s`);

    // ── Frame ──
    const top = el("div", "rpTop");
    const kpis = el("div", "rpKpis");
    const nav = el("div", "rpNav");
    const navHead = el("div", "rpNavHead");
    const chart = el("div", "rpNavChart");
    nav.append(navHead, chart);
    top.append(kpis, nav);
    const tabBar = el("div", "rpTabs");
    tabBar.setAttribute("role", "tablist");
    header.after(top, tabBar);
    const views = {};
    for (const name of ["overview", "deaths", "history"]) {
      views[name] = el("div", `rpView rp-${name}`);
      body.append(views[name]);
    }
    const tools = el("div", "rpTools");
    body.before(tools);
    const tabs = Object.fromEntries(TABS.map((name) => {
      const node = button("rpTab", "", () => show(name));
      node.setAttribute("role", "tab");
      node.dataset.tab = name;
      tabBar.append(node);
      return [name, node];
    }));
    tabBar.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const open = TABS.filter((name) => !tabs[name].disabled);
      const next = open[(open.indexOf(tab) + step + open.length) % open.length];
      show(next);
      tabs[next].focus();
    });

    // ── State ──
    let tab = "overview";
    try { const saved = localStorage.getItem(TAB_KEY); if (TABS.includes(saved)) tab = saved; } catch { /* the overview */ }
    let source = null;
    let model = null;
    let fightKey = "";
    let focus = null;
    let range = null; // { from, to } in ms
    let history = null; // the saved fights' summaries
    let other = null; // { id, record, model } compared with
    let compareWith = "history";
    let settingRange = false;
    const saved = () => source?.record || null;

    const info = (id) => {
      const known = hooks.describe(id) || {};
      return { name: known.name || `#${id}`, color: known.color || "", job: known.job || "" };
    };
    const nameNode = (id, className = "rpName") => {
      const who = info(id);
      const node = el("span", className, who.name);
      if (who.color) node.style.color = who.color;
      return node;
    };
    const skillName = (code, fallback = "") => window.i18n?.getSkillName?.(code, "") || fallback || (code ? `#${code}` : T("unknown"));

    // ── Notes and markers, kept on this PC by fight ──
    const readNotes = () => { try { return JSON.parse(localStorage.getItem(NOTES_KEY)) || {}; } catch { return {}; } };
    const noteOf = () => readNotes()[saved()?.id] || { text: "", markers: [] };
    const keepNote = (note) => {
      const id = saved()?.id;
      if (!id) return;
      const notes = readNotes();
      delete notes[id];
      if (note.text.trim() || note.markers.length) notes[id] = note;
      const ids = Object.keys(notes);
      for (const old of ids.slice(0, Math.max(0, ids.length - MAX_NOTED))) delete notes[old];
      try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch { /* full: not kept */ }
    };

    // ── A part of the fight ──
    const span = () => (range ? [range.from, range.to] : [0, model.durationMs]);
    const setRange = (from, to) => {
      if (!saved() || !model.timed) return;
      const a = Math.max(0, Math.min(from, to));
      const b = Math.min(model.durationMs, Math.max(from, to));
      range = b - a >= 1000 && (a > 0 || b < model.durationMs) ? { from: a, to: b } : null;
      settingRange = true;
      if (range) hooks.replay()?.setRange?.(range.from, range.to); else hooks.replay()?.exit?.();
      settingRange = false;
      hooks.setView(range);
      renderTop();
      renderOverview();
    };
    // Around a moment, in the timeline.
    const jump = (at) => {
      show("timeline");
      setRange(at - 10_000, at + 5_000);
    };

    // ── Key figures ──
    const renderKpis = () => {
      const [from, to] = span();
      const rows = R.players(model, from, to);
      const me = rows.find((p) => p.id === focus) || null;
      const total = rows.reduce((sum, p) => sum + p.damage, 0);
      const seconds = Math.max(1, (to - from) / 1000);
      const deaths = model.deaths ? model.deaths.filter((d) => d.at >= from && d.at <= to).length : null;
      const cards = [
        [T("kpi.duration"), clock(to - from), "", range ? T("scope.part") : T("scope.whole")],
        [T("kpi.groupDps"), rate(total / seconds), "accent", amount(total)],
      ];
      if (me) cards.push([info(me.id).name, rate(me.dps), "gold", T("kpi.rank", { rank: rows.indexOf(me) + 1, count: rows.length, share: percent(me.share, 1) })]);
      if (me && me.active !== null) cards.push([T("kpi.active"), percent(me.active), "", T("kpi.activeHint"), T("help.active")]);
      cards.push([T("kpi.deaths"), deaths === null ? "–" : whole(deaths), deaths ? "bad" : "", deaths === null ? T("kpi.notRecorded") : deaths ? T("kpi.lost", { amount: amount(R.deathCosts(model).filter((d) => d.at >= from && d.at <= to).reduce((s, d) => s + (d.lost || 0), 0)) }) : T("kpi.noDeaths"), T("help.lost")]);
      kpis.replaceChildren(...cards.map(([label, value, tone, hint, help]) => {
        const card = el("div", `rpKpi${tone ? ` is-${tone}` : ""}`);
        card.append(el("span", "", label), el("strong", "", value), el("small", "", hint));
        if (help) { card.title = help; card.classList.add("hasHelp"); }
        return card;
      }));
    };

    // ── The whole fight small: drag to choose a part ──
    const W = 1000;
    const H = 46;
    const renderNav = () => {
      const canPick = !!saved() && model.timed;
      const presets = canPick ? [
        ["whole", () => setRange(0, model.durationMs), !range],
        ["first", () => setRange(0, 30_000), range?.from === 0 && range?.to === 30_000],
        ["burst", () => { const p = R.strongest(model, 30_000); setRange(p.from, p.to); }, false],
        ["last", () => setRange(model.durationMs - 30_000, model.durationMs), false],
      ] : [];
      const label = el("span", "rpNavScope", range ? `${clock(range.from)} – ${clock(range.to)}` : T("scope.whole"));
      const hint = el("span", "rpNavHint", canPick ? T("nav.hint") : "");
      const group = el("div", "rpChips");
      for (const [name, go, on] of presets) {
        const chip = button(`rpChip${on ? " isActive" : ""}`, T(`nav.${name}`), go);
        chip.setAttribute("aria-pressed", String(!!on));
        group.append(chip);
      }
      navHead.replaceChildren(label, hint, group);
      if (chart.dataset.busy) return;
      const values = R.curve(model);
      const mine = focus ? R.curve(model, focus) : null;
      const peak = Math.max(1, ...values);
      const x = (ms) => (ms / model.durationMs) * W;
      const line = (list) => list.map((v, i) => `${i ? "L" : "M"}${x(Math.min(model.durationMs, i * 1000 + 500)).toFixed(1)} ${(H - (v / peak) * (H - 5)).toFixed(1)}`).join("");
      const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", role: "img", "aria-label": T("nav.label") });
      for (const w of model.stagger || []) root.append(svg("rect", { class: "rpNavStagger", x: x(w.start), y: 0, width: Math.max(1, x(w.end - w.start)), height: H }));
      root.append(svg("path", { class: "rpNavArea", d: `${line(values)}L${W} ${H}L0 ${H}Z` }));
      if (mine) root.append(svg("path", { class: "rpNavMine", d: line(mine) }));
      const marks = el("div", "rpNavMarks");
      const mark = (at, className, title) => {
        const node = el("span", className);
        node.style.left = `${(at / model.durationMs) * 100}%`;
        node.title = title;
        marks.append(node);
      };
      for (const d of model.deaths || []) mark(d.at, "rpNavDeath", `${clock(d.at)} · ${T("death.of", { name: info(d.actorId).name })}`);
      for (const m of noteOf().markers) mark(m.at, "rpNavMarker", `${clock(m.at)} · ${m.text}`);
      const window_ = el("div", "rpNavWindow");
      window_.hidden = !range;
      if (range) Object.assign(window_.style, { left: `${(range.from / model.durationMs) * 100}%`, width: `${((range.to - range.from) / model.durationMs) * 100}%` });
      chart.classList.toggle("canPick", canPick);
      chart.replaceChildren(root, window_, marks);
    };
    const timeAt = (clientX) => {
      const box = chart.getBoundingClientRect();
      return Math.max(0, Math.min(1, (clientX - box.left) / Math.max(1, box.width))) * model.durationMs;
    };
    chart.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !model || !chart.classList.contains("canPick")) return;
      const begin = timeAt(event.clientX);
      const frame = chart.querySelector(".rpNavWindow");
      chart.dataset.busy = "1";
      chart.setPointerCapture(event.pointerId);
      let end = begin;
      const move = (e) => {
        end = timeAt(e.clientX);
        frame.hidden = false;
        Object.assign(frame.style, { left: `${(Math.min(begin, end) / model.durationMs) * 100}%`, width: `${(Math.abs(end - begin) / model.durationMs) * 100}%` });
      };
      const done = (e) => {
        chart.removeEventListener("pointermove", move);
        chart.removeEventListener("pointerup", done);
        chart.removeEventListener("pointercancel", done);
        delete chart.dataset.busy;
        if (e.type === "pointerup") setRange(begin, end); else renderNav();
      };
      chart.addEventListener("pointermove", move);
      chart.addEventListener("pointerup", done);
      chart.addEventListener("pointercancel", done);
    });
    const renderTop = () => { renderKpis(); renderNav(); };

    // ── Overview ──
    const summary = () => {
      const id = saved()?.id;
      return id ? (history || []).find((f) => f.id === id) || null : null;
    };
    const benchmark = () => {
      const current = summary();
      return current && focus === model.meId ? window.BBFightInsights?.personalMedianBenchmark?.(current, history) || null : null;
    };
    const wording = (f) => {
      const v = f.vars;
      const vars = { ...v, name: v.who ? info(v.who).name : "", otherName: v.other ? info(v.other).name : "", count: v.count, total: v.total,
        percent: percent(v.percent), otherPercent: percent(v.otherPercent), lost: amount(v.lost), time: clock(v.ms), buff: v.buff ? hooks.buffName(v.buff) : "",
        skill: v.code ? skillName(v.code, v.name) : "", from: clock(v.from), to: clock(v.to), dps: rate(v.dps) };
      return [T(`find.${f.key}.title`, vars), T(`find.${f.key}.text`, vars)];
    };
    const renderOverview = () => {
      const [from, to] = span();
      const rows = R.players(model, from, to);
      const left = el("div", "rpColumn");
      const right = el("div", "rpColumn");

      const found = R.findings(model, focus, benchmark());
      const cards = el("div", "rpFindings");
      for (const f of found) {
        const [title, text] = wording(f);
        const card = button(`rpFinding is-${f.tone}`, "", () => (f.at !== null && f.view === "timeline" ? jump(f.at) : show(f.view)));
        card.append(icon({ good: "circle-check", bad: "triangle-alert", info: "info" }[f.tone]), el("strong", "", title), el("span", "", text), el("em", "", `${T(`tab.${f.view}`)} →`));
        cards.append(card);
      }
      left.append(section(T("find.heading"), T("find.hint", { name: focus ? info(focus).name : T("everyone") }), cards));

      const table = el("div", "rpTable");
      table.setAttribute("role", "table");
      const head = el("div", "rpRow rpHead");
      head.setAttribute("role", "row");
      const columns = [["player"], ["dps"], ["share"], ["active", T("help.active")], ["crit"], ["heal"], ["taken", T("help.taken")], ["deaths"]];
      for (const [key, help] of columns) {
        const cell = el("span", "", T(`col.${key}`));
        cell.setAttribute("role", "columnheader");
        if (help) { cell.title = help; cell.classList.add("hasHelp"); }
        head.append(cell);
      }
      table.append(head);
      const best = rows[0]?.damage || 1;
      for (const p of rows) {
        const row = button(`rpRow${p.id === focus ? " isFocus" : ""}`, "", () => { focus = p.id; renderAll(); });
        row.setAttribute("role", "row");
        row.title = T("focusHint");
        row.style.setProperty("--share", `${(p.damage / best) * 100}%`);
        const who = info(p.id);
        row.style.setProperty("--who", who.color || "var(--bb-accent)");
        const name = el("span", "rpWho");
        if (who.job) {
          const img = document.createElement("img");
          img.src = `./assets/${who.job}.png`;
          img.alt = "";
          img.addEventListener("error", () => img.remove());
          name.append(img);
        }
        name.append(nameNode(p.id));
        if (p.id === model.meId) name.append(el("b", "rpYou", T("you")));
        row.append(name, el("span", "rpStrong", rate(p.dps)), el("span", "", percent(p.share, 1)), el("span", "", percent(p.active)), el("span", "", percent(p.crit)),
          el("span", "", p.heal > 0 ? amount(p.heal) : "–"), el("span", "", amount(p.taken)), el("span", p.deaths ? "rpBad" : "", p.deaths === null ? "–" : whole(p.deaths)));
        table.append(row);
      }
      left.append(section(T("group.heading"), range ? T("group.part", { from: clock(from), to: clock(to) }) : T("group.hint"), table));

      const me = rows.find((p) => p.id === focus);
      if (me) {
        const skills = new Map();
        for (const r of model.damage) {
          if (r.actorId !== focus) continue;
          const f = range ? r.ts.filter((t) => t >= from && t <= to).length / Math.max(1, r.ts.length) : 1;
          const s = skills.get(r.name) || { code: r.code, name: r.name, dmg: 0 };
          s.dmg += r.dmg * f;
          skills.set(r.name, s);
        }
        const list = bars([...skills.values()].filter((s) => s.dmg > 0).sort((a, b) => b.dmg - a.dmg).slice(0, 6), (s) => skillName(s.code, s.name), (s) => s.dmg, (s) => `${amount(s.dmg)} · ${percent((s.dmg / Math.max(1, me.damage)) * 100)}`);
        right.append(section(T("skills.heading", { name: info(focus).name }), "", list, [T("skills.all"), () => { hooks.selectPlayer(focus); show("skills"); }]));
        if (model.buffs) {
          const ups = R.buffUptimes(model, focus).filter((b) => hooks.buffShown(b.track)).sort((a, b) => b.percent - a.percent).slice(0, 6);
          const node = ups.length ? bars(ups, (b) => hooks.buffName(b.track), (b) => b.percent, (b) => percent(b.percent), 100) : el("p", "rpEmpty", T("buffs.none"));
          right.append(section(T("buffs.heading", { name: info(focus).name }), T("buffs.hint"), node, [T("buffs.all"), () => { hooks.selectPlayer(focus); show("timeline"); }]));
        }
      }
      if (saved()) right.append(notes());
      views.overview.replaceChildren(left, right);
      drawIcons();
    };
    const section = (title, hint, content, action) => {
      const node = el("section", "rpCard");
      const head = el("header");
      head.append(el("h3", "", title));
      if (hint) head.append(el("span", "", hint));
      if (action) head.append(button("rpLink", action[0], action[1]));
      node.append(head, content);
      return node;
    };
    const bars = (rows, label, value, text, max = 0) => {
      const list = el("div", "rpBars");
      const best = max || Math.max(1, ...rows.map(value));
      for (const row of rows) {
        const item = el("div", "rpBar");
        item.style.setProperty("--share", `${Math.min(100, (value(row) / best) * 100)}%`);
        const name = el("span", "", label(row));
        name.title = name.textContent;
        item.append(name, el("b", "", text(row)));
        list.append(item);
      }
      return list;
    };

    const notes = () => {
      const wrap = el("div", "rpNotes");
      const note = noteOf();
      const text = document.createElement("textarea");
      text.value = note.text;
      text.maxLength = 2000;
      text.rows = 3;
      text.placeholder = T("notes.placeholder");
      text.setAttribute("aria-label", T("notes.heading"));
      text.addEventListener("input", () => keepNote({ ...noteOf(), text: text.value }));
      const form = el("form", "rpMarkerForm");
      const time = document.createElement("input");
      time.type = "text";
      time.value = clock(range ? range.from : 0);
      time.setAttribute("aria-label", T("notes.time"));
      const what = document.createElement("input");
      what.type = "text";
      what.maxLength = 60;
      what.placeholder = T("notes.marker");
      what.setAttribute("aria-label", T("notes.marker"));
      const add = el("button", "rpChip", T("notes.add"));
      add.type = "submit";
      form.append(time, what, add);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const parts = /^\s*(?:(\d{1,3}):)?(\d{1,3})\s*$/.exec(time.value);
        const at = parts ? (Number(parts[1] || 0) * 60 + Number(parts[2])) * 1000 : NaN;
        const valid = Number.isFinite(at) && at <= model.durationMs;
        time.setAttribute("aria-invalid", String(!valid));
        if (!valid || !what.value.trim()) return;
        const now = noteOf();
        keepNote({ ...now, markers: [...now.markers, { at, text: what.value.trim() }].sort((a, b) => a.at - b.at).slice(0, 30) });
        renderNav();
        renderOverview();
      });
      wrap.append(text, form);
      if (note.markers.length) {
        const list = el("ul", "rpMarkers");
        note.markers.forEach((m, index) => {
          const item = el("li");
          const remove = button("rpIconButton", "×", () => {
            const now = noteOf();
            keepNote({ ...now, markers: now.markers.filter((_, i) => i !== index) });
            renderNav();
            renderOverview();
          });
          remove.setAttribute("aria-label", T("notes.remove", { name: m.text }));
          item.append(button("rpLink", clock(m.at), () => jump(m.at)), el("span", "", m.text), remove);
          list.append(item);
        });
        wrap.append(list);
      }
      return section(T("notes.heading"), T("notes.hint"), wrap);
    };

    // ── Deaths ──
    const renderDeaths = () => {
      const view = views.deaths;
      if (!model.deaths) { view.replaceChildren(el("p", "rpEmpty", T("death.unknown"))); return; }
      if (!model.deaths.length) { view.replaceChildren(el("p", "rpEmpty is-good", T("death.none"))); return; }
      const costs = R.deathCosts(model);
      const killers = new Map();
      for (const d of costs) {
        const last = d.hits.at(-1);
        if (last) killers.set(last.skill, (killers.get(last.skill) || 0) + 1);
      }
      const intro = el("div", "rpDeathIntro");
      const lost = costs.reduce((sum, d) => sum + (d.lost || 0), 0);
      intro.append(el("strong", "", T("death.summary", { count: costs.length, lost: amount(lost) })), el("span", "", T("help.lost")));
      if (killers.size) {
        const list = el("div", "rpKillers");
        list.append(el("span", "", T("death.killers")));
        for (const [skill, count] of [...killers].sort((a, b) => b[1] - a[1]).slice(0, 4)) list.append(el("b", "", `${count}× ${skillName(skill)}`));
        intro.append(list);
      }
      const cards = costs.map((d) => {
        const card = el("article", "rpDeath");
        const head = el("header");
        head.append(el("time", "", clock(d.at)), nameNode(d.actorId), el("span", "rpDeathDown", d.until === null ? T("death.stayed") : T("death.down", { time: Math.round(d.downMs / 1000) })));
        if (d.lost) head.append(el("span", "rpBad", T("death.cost", { amount: amount(d.lost) })));
        head.append(button("rpLink", T("death.show"), () => jump(d.at)));
        card.append(head);
        if (d.hits.length) {
          const most = Math.max(1, ...d.hits.map((h) => h.damage));
          const list = el("ol", "rpHits");
          d.hits.slice(-6).forEach((h, i, all) => {
            const item = el("li", i === all.length - 1 ? "isLast" : "");
            item.style.setProperty("--share", `${(h.damage / most) * 100}%`);
            const before = Math.max(0, d.at - h.at) / 1000;
            const mob = h.mob ? window.i18n?.getNpcName?.(h.mob, "") : "";
            item.append(el("span", "", before < 0.1 ? T("death.lastHit") : T("death.before", { time: new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(before) })), el("strong", "", skillName(h.skill)), el("small", "", mob || ""), el("b", "", whole(h.damage)));
            list.append(item);
          });
          card.append(list);
        } else card.append(el("p", "rpEmpty", T("death.noHits")));
        const active = model.buffs ? window.bbFightReportAnalysis?.activeBuffsAt?.(model.buffs, d.actorId, d.at) || [] : [];
        const shown = active.filter(hooks.buffShown);
        if (shown.length) {
          const list = el("div", "rpTags");
          list.append(el("span", "", T("death.buffs")));
          for (const track of shown.slice(0, 10)) list.append(el("b", "", hooks.buffName(track)));
          card.append(list);
        }
        return card;
      });
      const grid = el("div", "rpDeaths");
      grid.append(...cards);
      view.replaceChildren(intro, grid);
    };

    // ── Compare with an earlier fight ──
    const candidates = () => {
      const current = summary();
      if (!current) return [];
      const same = (f) => (current.mobCode ? Number(f.mobCode) === Number(current.mobCode) : f.bossName === current.bossName) && Number(f.dungeonId) === Number(current.dungeonId);
      return (history || []).filter((f) => f.id !== current.id && !f.isLive && !f.isTrain && f.myName && f.myName === current.myName && Number(f.myServer) === Number(current.myServer)
        && Number(f.durationMs) > 0 && Number(f.myDamage) > 0 && same(f));
    };
    const dpsOf = (f) => (Number(f.myDamage) * 1000) / Number(f.durationMs);
    const loadOther = async (id) => {
      const key = fightKey;
      const raw = await window.javaBridge?.getFightDetails?.(String(id));
      let record = null;
      try { record = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { /* below */ }
      if (key !== fightKey) return;
      other = { id, record, loaded: true, model: record ? R.build(sourceOf(record)) : null };
      renderHistory();
    };
    const renderHistory = () => {
      const view = views.history;
      const list = candidates();
      if (!list.length || !model.meId) { view.replaceChildren(el("p", "rpEmpty", T("compare.none"))); return; }
      const best = list.reduce((a, b) => (dpsOf(b) > dpsOf(a) ? b : a));
      if (!other || !list.some((f) => f.id === other.id)) { other = { id: best.id, record: null, model: null }; void loadOther(best.id); }
      const day = (f) => new Intl.DateTimeFormat(locale(), { dateStyle: "short", timeStyle: "short" }).format(Number(f.startTimeMs));
      const pick = document.createElement("select");
      pick.className = "rpSelect";
      pick.setAttribute("aria-label", T("compare.with"));
      for (const f of [...list].sort((a, b) => b.startTimeMs - a.startTimeMs).slice(0, 40)) {
        const option = el("option", "", `${day(f)} · ${rate(dpsOf(f))} · ${clock(f.durationMs)}${f.id === best.id ? ` · ${T("compare.best")}` : ""}`);
        option.value = f.id;
        pick.append(option);
      }
      pick.value = other.id;
      pick.addEventListener("change", () => { other = { id: pick.value, record: null, model: null }; renderHistory(); void loadOther(pick.value); });
      const bar = el("label", "rpCompareBar");
      bar.append(el("span", "", T("compare.with")), pick);
      if (!other.model) { view.replaceChildren(bar, el("p", "rpEmpty", other.loaded ? T("compare.failed") : T("compare.loading"))); return; }
      const result = R.compareFights(model, other.model, model.meId, other.model.meId);
      const [a, b] = [result.a, result.b];
      const rows = [
        ["myDps", a.me?.dps, b.me?.dps, rate, 1], ["groupDps", a.groupDps, b.groupDps, rate, 1], ["duration", a.durationMs, b.durationMs, clock, -1],
        ["share", a.me?.share, b.me?.share, (v) => percent(v, 1), 1], ["active", a.me?.active, b.me?.active, percent, 1], ["crit", a.me?.crit, b.me?.crit, percent, 1], ["back", a.me?.back, b.me?.back, percent, 1],
        ["myDeaths", a.me?.deaths, b.me?.deaths, whole, -1], ["groupDeaths", a.deaths, b.deaths, whole, -1],
      ];
      const table = el("div", "rpVs");
      table.append(el("span"), el("b", "", T("compare.this")), el("b", "", day(list.find((f) => f.id === other.id))), el("b", "", T("compare.diff")));
      for (const [key, x, y, format, better] of rows) {
        const known = Number.isFinite(x) && Number.isFinite(y);
        const diff = known ? x - y : 0;
        const relative = ["myDps", "groupDps", "duration"].includes(key);
        const text = !known ? "–" : diff === 0 ? "=" : `${diff > 0 ? "+" : "−"}${relative ? percent(Math.abs(diff / (y || 1)) * 100, 1) : ["myDeaths", "groupDeaths"].includes(key) ? whole(Math.abs(diff)) : new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(Math.abs(diff))}`;
        table.append(el("span", "", T(`vs.${key}`)), el("strong", "", known || Number.isFinite(x) ? format(x) : "–"), el("span", "", Number.isFinite(y) ? format(y) : "–"),
          el("em", !known || Math.abs(diff) < 1e-9 ? "" : diff * better > 0 ? "rpGood" : "rpBad", text));
      }
      // Both damage curves of the player, over each other.
      const curves = [R.curve(model, model.meId), R.curve(other.model, other.model.meId)];
      const longest = Math.max(model.durationMs, other.model.durationMs);
      const peak = Math.max(1, ...curves[0], ...curves[1]);
      const root = svg("svg", { viewBox: "0 0 1000 130", preserveAspectRatio: "none", role: "img", "aria-label": T("compare.curve") });
      curves.forEach((values, i) => root.append(svg("path", { class: i ? "rpCurveOther" : "rpCurveThis",
        d: values.map((v, n) => `${n ? "L" : "M"}${(((n * 1000 + 500) / longest) * 1000).toFixed(1)} ${(128 - (v / peak) * 122).toFixed(1)}`).join("") })));
      const curve = el("div", "rpCurves");
      const legend = el("div", "rpLegend");
      legend.append(el("span", "isThis", T("compare.this")), el("span", "isOther", T("compare.other")));
      const scale = el("div", "rpCurveScale");
      scale.append(el("span", "", "0:00"), el("span", "", clock(longest / 2)), el("span", "", clock(longest)));
      curve.append(legend, root, scale);
      const skills = el("div", "rpSkillDiff");
      const most = Math.max(1, ...result.skills.map((s) => Math.abs(s.diff)));
      skills.append(el("b", "", T("col.skill")), el("b", "", T("compare.this")), el("b", "", T("compare.other")), el("b", "", T("compare.dpsDiff")));
      for (const s of result.skills.slice(0, 12)) {
        const diff = el("em", s.diff >= 0 ? "rpGood" : "rpBad", `${s.diff >= 0 ? "+" : "−"}${rate(Math.abs(s.diff))}`);
        diff.style.setProperty("--share", `${(Math.abs(s.diff) / most) * 100}%`);
        const cell = (x) => el("span", "", x ? `${rate(x.dps)} · ${T("compare.perMinute", { count: new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(x.hits) })}` : "–");
        skills.append(el("span", "rpSkillName", skillName(s.code, s.name)), cell(s.a), cell(s.b), diff);
      }
      const left = el("div", "rpColumn");
      left.append(section(T("compare.figures"), T("compare.note"), table));
      const right = el("div", "rpColumn");
      right.append(section(T("compare.curve"), "", curve), section(T("compare.skills"), T("compare.skillsHint"), skills));
      const columns = el("div", "rpColumns");
      columns.append(left, right);
      view.replaceChildren(bar, columns);
    };

    // ── The line of tools under the tabs ──
    const renderTools = () => {
      tools.replaceChildren();
      const chips = (label, options) => {
        const group = el("div", "rpChips");
        group.append(el("span", "rpToolLabel", label));
        for (const [text, on, go, color] of options) {
          const chip = button(`rpChip${on ? " isActive" : ""}`, text, go);
          chip.setAttribute("aria-pressed", String(!!on));
          if (color) chip.style.setProperty("--who", color);
          group.append(chip);
        }
        tools.append(group);
      };
      if (tab === "timeline") {
        const chosen = hooks.selected();
        chips(T("tools.buffsOf"), [[T("everyone"), !chosen, () => hooks.selectPlayer(null)],
          ...R.players(model).map((p) => [info(p.id).name, chosen === p.id, () => hooks.selectPlayer(p.id), info(p.id).color])]);
      } else if (tab === "skills") {
        const toggles = [...panel.querySelectorAll(".detailsColumnToggle")];
        const shown = toggles.filter((c) => c.checked).map((c) => c.dataset.column).sort().join();
        const all = toggles.map((c) => c.dataset.column);
        chips(T("tools.columns"), [...Object.entries(PRESETS), ["all", all]].map(([name, columns]) => [T(`columns.${name}`), shown === columns.filter((c) => all.includes(c)).sort().join(), () => {
          for (const c of toggles) if (c.checked !== columns.includes(c.dataset.column)) { c.checked = !c.checked; c.dispatchEvent(new Event("change", { bubbles: true })); }
          renderTools();
        }]));
        tools.append(el("span", "rpToolHint", T("tools.columnsHint")));
      } else if (tab === "compare" && saved()) {
        chips(T("tools.compare"), [["history", "compare.modeHistory"], ["players", "compare.modePlayers"]].map(([name, key]) => [T(key), compareWith === name, () => { compareWith = name; show("compare"); }]));
      }
      tools.hidden = !tools.childElementCount;
    };

    const renderTabs = () => {
      for (const name of TABS) {
        const node = tabs[name];
        const text = el("span", "", T(`tab.${name}`));
        node.replaceChildren(icon(ICONS[name]), text);
        if (name === "deaths" && model?.deaths?.length) node.append(el("b", "", String(model.deaths.length)));
        node.disabled = name === "compare" && !saved();
        node.setAttribute("aria-selected", String(name === tab));
        node.tabIndex = name === tab ? 0 : -1;
      }
      drawIcons();
    };

    function show(name) {
      tab = name === "compare" && !saved() ? "overview" : name;
      try { localStorage.setItem(TAB_KEY, tab); } catch { /* not kept */ }
      if (!model) return;
      panel.dataset.rpTab = tab;
      panel.dataset.rpCompare = compareWith;
      // A replay plays where its figures show.
      if (!range && !["skills", "timeline"].includes(tab)) hooks.replay()?.exit?.();
      hooks.compare(tab === "compare" && compareWith === "players");
      renderTabs();
      renderTools();
      if (tab === "overview") renderOverview();
      if (tab === "deaths") renderDeaths();
      if (tab === "compare") renderHistory();
      if (tab === "timeline" || tab === "skills") hooks.redraw();
    }

    const sourceOf = (record) => ({ durationMs: record.durationMs || record.details?.battleTime, skills: record.details?.skills, healSkills: record.details?.healSkills, deaths: record.details?.deaths,
      actors: record.actors, buffs: record.buffs, stagger: record.stagger, targetId: record.targetId, meId: record.localActorId });
    const renderAll = () => {
      renderTop();
      show(tab);
    };

    // The fight drawn by details.js: a saved one once, a live one every time.
    const update = (next) => {
      const key = next.record ? `saved:${next.record.id}` : "live";
      const first = key !== fightKey;
      if (!first && next.record) { if (tab === "timeline") renderTools(); return; }
      source = next;
      model = R.build(next.record ? sourceOf(next.record) : next);
      if (!(model.durationMs > 0)) { panel.classList.remove("rp"); model = null; fightKey = ""; return; }
      panel.classList.add("rp");
      if (first) {
        fightKey = key;
        range = null;
        other = null;
        focus = model.meId && R.players(model).some((p) => p.id === model.meId) ? model.meId : R.players(model)[0]?.id ?? null;
        if (next.record) void loadHistory();
      }
      // A live fight keeps a view someone is reading: only its figures move.
      if (first || tab !== "overview" || !views.overview.contains(document.activeElement) || document.activeElement.tagName !== "TEXTAREA") renderAll();
    };
    const loadHistory = async () => {
      const key = fightKey;
      await window.javaBridge?.refreshFightHistory?.();
      if (key !== fightKey || !model) return;
      history = Array.isArray(window._cachedFightHistory) ? window._cachedFightHistory : [];
      if (tab === "overview") renderOverview();
      if (tab === "compare") renderHistory();
    };
    const clear = () => {
      source = null;
      model = null;
      fightKey = "";
      range = null;
      hooks.compare(false);
    };
    window.i18n?.onChange?.(() => { if (model) renderAll(); });
    // Names or the list of hidden buffs arrived after the first drawing.
    const tablesLoaded = () => {
      if (!model) return;
      if (tab === "overview" && document.activeElement?.tagName !== "TEXTAREA") renderOverview();
      if (tab === "deaths") renderDeaths();
    };
    return { update, clear, tablesLoaded, rangeLeft: () => { if (range && !settingRange) { range = null; if (model) { renderTop(); if (tab === "overview") renderOverview(); } } } };
  };
  window.fightReport = { attach };
})();
