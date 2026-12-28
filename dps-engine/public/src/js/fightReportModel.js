// The figures behind the fight report (fightReport.js): players, the damage
// curve, deaths, findings and the comparison of two fights. No DOM and no
// text, so Node tests it.
//
// Everything comes from what a fight holds. A skill keeps each hit's time but
// not its amount, so a part of a fight counts hits exactly and shares the
// skill's damage evenly over them (as the replay does). What a fight does not
// hold is null, never 0.
(function (root) {
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const list = (v) => (Array.isArray(v) ? v : []);
  // A gap between two hits longer than this is time not spent attacking.
  const IDLE_GAP_MS = 2500;

  // `source`: { durationMs, skills, healSkills, deaths, actors, buffs, stagger,
  // targetId, meId }, from a saved fight or a live one.
  const build = (source) => {
    const rows = (skills) => list(skills).map((s) => {
      const ts = list(s?.hitTimestamps).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
      return { actorId: num(s?.actorId), code: num(s?.code), name: String(s?.name || ""), isDot: !!s?.isDot, dmg: num(s?.dmg),
        hits: num(s?.time), crit: num(s?.crit), back: num(s?.back), perfect: num(s?.perfect), ts };
    });
    const damage = rows(source.skills);
    const lastHit = damage.reduce((m, r) => Math.max(m, r.ts.at(-1) || 0), 0);
    const durationMs = num(source.durationMs) || lastHit;
    const actors = new Map(list(source.actors).map((a) => [num(a.actorId), a]));
    const deaths = Array.isArray(source.deaths)
      ? source.deaths.filter((d) => Number.isFinite(Number(d?.tsMs)) && Number(d.tsMs) >= 0).map((d) => ({
        actorId: num(d.actorId), at: num(d.tsMs),
        until: d.revivedMs == null || !Number.isFinite(Number(d.revivedMs)) ? null : num(d.revivedMs),
        hits: list(d.hits).map((h) => ({ at: num(h.tsMs), skill: num(h.skill), damage: num(h.damage), mob: num(h.mob) })),
      })).sort((a, b) => a.at - b.at)
      : null;
    return { damage, heals: rows(source.healSkills), durationMs, actors, deaths, buffs: Array.isArray(source.buffs) ? source.buffs : null,
      stagger: Array.isArray(source.stagger) ? source.stagger : null, targetId: num(source.targetId), meId: num(source.meId) || null,
      timed: damage.some((r) => r.ts.length > 0) };
  };

  const upTo = (ts, t) => {
    let lo = 0;
    let hi = ts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ts[mid] <= t) lo = mid + 1; else hi = mid;
    }
    return lo;
  };
  const isWhole = (m, from, to) => from <= 0 && to >= m.durationMs;
  // The share of a row's hits from `from` to `to`.
  const share = (m, row, from, to) => {
    if (isWhole(m, from, to)) return 1;
    return row.ts.length ? (upTo(row.ts, to) - upTo(row.ts, from - 1)) / row.ts.length : 0;
  };

  // When a player was up between `from` and `to`: [[start, end], ...].
  const aliveSpans = (m, actorId, from, to) => {
    const spans = [];
    let at = from;
    for (const d of m.deaths || []) {
      if (d.actorId !== actorId) continue;
      const until = d.until ?? m.durationMs;
      if (until <= at || d.at >= to) continue;
      if (d.at > at) spans.push([at, d.at]);
      at = Math.max(at, until);
    }
    if (at < to) spans.push([at, to]);
    return spans;
  };
  const length = (spans) => spans.reduce((sum, [a, b]) => sum + b - a, 0);

  // The time a player was attacking, of the time they were up.
  const activity = (m, actorId, from, to) => {
    const ts = m.damage.filter((r) => r.actorId === actorId && !r.isDot).flatMap((r) => r.ts).sort((a, b) => a - b);
    const spans = aliveSpans(m, actorId, from, to);
    const up = length(spans);
    if (!ts.length || up <= 0) return null;
    let idle = 0;
    for (const [a, b] of spans) {
      let last = a;
      for (const t of ts.slice(upTo(ts, a - 1), upTo(ts, b))) {
        idle += Math.max(0, t - last - IDLE_GAP_MS);
        last = t;
      }
      idle += Math.max(0, b - last - IDLE_GAP_MS);
    }
    return Math.max(0, (up - idle) / up) * 100;
  };

  const players = (m, from = 0, to = m.durationMs) => {
    const by = new Map();
    const get = (id) => {
      if (!by.has(id)) by.set(id, { id, damage: 0, heal: 0, hits: 0, crit: 0, back: 0 });
      return by.get(id);
    };
    for (const r of m.damage) {
      if (!(r.actorId > 0)) continue;
      const f = share(m, r, from, to);
      const p = get(r.actorId);
      p.damage += r.dmg * f;
      if (r.isDot) continue;
      p.hits += r.hits * f;
      p.crit += r.crit * f;
      p.back += r.back * f;
    }
    for (const r of m.heals) if (r.actorId > 0) get(r.actorId).heal += r.dmg * share(m, r, from, to);
    const seconds = Math.max(1, (to - from) / 1000);
    const total = [...by.values()].reduce((sum, p) => sum + p.damage, 0);
    const whole = isWhole(m, from, to);
    return [...by.values()].map((p) => {
      const actor = m.actors.get(p.id);
      const own = m.deaths?.filter((d) => d.actorId === p.id && d.at >= from && d.at <= to);
      return { id: p.id, damage: p.damage, dps: p.damage / seconds, share: total > 0 ? (p.damage / total) * 100 : 0, heal: p.heal, hps: p.heal / seconds,
        hits: Math.round(p.hits), crit: p.hits > 0 ? (p.crit / p.hits) * 100 : null, back: p.hits > 0 ? (p.back / p.hits) * 100 : null,
        active: m.timed ? activity(m, p.id, from, to) : null,
        // Damage taken has no times: known for the whole fight only.
        taken: whole && actor && Number.isFinite(Number(actor.damageReceived)) ? num(actor.damageReceived) : null,
        deaths: own ? own.length : null, downMs: m.deaths ? to - from - length(aliveSpans(m, p.id, from, to)) : null };
    }).sort((a, b) => b.damage - a.damage || b.heal - a.heal);
  };

  // Damage per second in steps, smoothed over five seconds: one value per step.
  const curve = (m, actorId = null, stepMs = 1000) => {
    const n = Math.max(1, Math.ceil(m.durationMs / stepMs));
    const raw = new Float64Array(n);
    for (const r of m.damage) {
      if ((actorId !== null && r.actorId !== actorId) || !r.ts.length) continue;
      const each = r.dmg / r.ts.length;
      for (const t of r.ts) raw[Math.min(n - 1, Math.max(0, Math.floor(t / stepMs)))] += each;
    }
    const reach = Math.max(1, Math.round(2500 / stepMs));
    return Array.from(raw, (_, i) => {
      let sum = 0;
      let count = 0;
      for (let j = Math.max(0, i - reach); j <= Math.min(n - 1, i + reach); j += 1) { sum += raw[j]; count += 1; }
      return (sum / count) * (1000 / stepMs);
    });
  };

  // The part of `lengthMs` with the most damage.
  const strongest = (m, lengthMs, actorId = null) => {
    if (m.durationMs <= lengthMs) return { from: 0, to: m.durationMs };
    const values = curve(m, actorId);
    const k = Math.round(lengthMs / 1000);
    let sum = values.slice(0, k).reduce((a, b) => a + b, 0);
    let best = sum;
    let at = 0;
    for (let i = k; i < values.length; i += 1) {
      sum += values[i] - values[i - k];
      if (sum > best) { best = sum; at = i - k + 1; }
    }
    return { from: at * 1000, to: Math.min(m.durationMs, at * 1000 + lengthMs) };
  };

  // What a death cost: the time down at the damage per second the player did
  // while up. An estimate; null where the player did no damage.
  const deathCosts = (m) => {
    const dps = new Map(players(m).map((p) => {
      const up = length(aliveSpans(m, p.id, 0, m.durationMs));
      return [p.id, up > 0 ? (p.damage / up) * 1000 : 0];
    }));
    return (m.deaths || []).map((d) => {
      const downMs = Math.max(0, (d.until ?? m.durationMs) - d.at);
      const each = dps.get(d.actorId);
      return { ...d, downMs, lost: each > 0 ? (downMs / 1000) * each : null };
    });
  };

  const segments = (track) => String(track?.segs || "").split(";").map((s) => s.split(",").map(Number))
    .filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > p[0]).sort((a, b) => a[0] - b[0]);
  // How long a buff was on an actor, its applications by several casters joined.
  const buffUptimes = (m, actorId) => {
    const by = new Map();
    for (const track of m.buffs || []) {
      if (num(track.on) !== actorId || track.summon || track.passive || !(num(track.id) > 0)) continue;
      const entry = by.get(num(track.id)) || { id: num(track.id), track, segments: [] };
      entry.segments.push(...segments(track));
      by.set(num(track.id), entry);
    }
    return [...by.values()].map((b) => {
      let up = 0;
      let end = 0;
      for (const [from, to] of b.segments.sort((x, y) => x[0] - y[0])) {
        const [lo, hi] = [Math.max(end, 0, from), Math.min(m.durationMs, to)];
        if (hi > lo) up += hi - lo;
        end = Math.max(end, hi);
      }
      return { id: b.id, track: b.track, percent: m.durationMs > 0 ? (up / m.durationMs) * 100 : 0 };
    });
  };

  // What stands out for a player, the weightiest first, three at most. Each
  // is { key, tone: "good" | "bad" | "info", vars, view, at }: fightReport.js
  // words them, `view` is the tab that shows more.
  const findings = (m, focusId, benchmark = null) => {
    const found = [];
    const add = (weight, key, tone, vars, view, at = null) => { if (weight > 0) found.push({ weight, key, tone, vars, view, at }); };
    const all = players(m);
    const me = all.find((p) => p.id === focusId) || null;
    const total = all.reduce((sum, p) => sum + p.damage, 0);
    const costs = deathCosts(m);
    const lost = costs.reduce((sum, d) => sum + (d.lost || 0), 0);
    if (m.deaths && !m.deaths.length) add(3, "noDeaths", "good", {}, "deaths");
    if (lost > 0 && total > 0) {
      const worst = costs.reduce((a, b) => ((b.lost || 0) > (a.lost || 0) ? b : a));
      add((lost / (total + lost)) * 100, "deathsCost", "bad", { count: costs.length, lost, percent: (lost / (total + lost)) * 100 }, "deaths", worst.at);
    }
    if (me) {
      const own = costs.filter((d) => d.actorId === me.id);
      const ownLost = own.reduce((sum, d) => sum + (d.lost || 0), 0);
      if (ownLost > 0) add((ownLost / (me.damage + ownLost)) * 100, "ownDeaths", "bad", { who: me.id, count: own.length, ms: own.reduce((s, d) => s + d.downMs, 0), lost: ownLost }, "deaths", own[0].at);
      if (benchmark && Math.abs(benchmark.deltaPercent) >= 3) {
        add(Math.abs(benchmark.deltaPercent), benchmark.deltaPercent > 0 ? "aboveMedian" : "belowMedian", benchmark.deltaPercent > 0 ? "good" : "bad",
          { percent: Math.abs(benchmark.deltaPercent), count: benchmark.samples }, "compare");
      }
      const active = all.filter((p) => p.active !== null && p.share >= 5).sort((a, b) => b.active - a.active)[0];
      if (me.active !== null && active) {
        if (active.id !== me.id && active.active - me.active >= 5) add((active.active - me.active) * 0.6, "lessActive", "bad", { who: me.id, percent: me.active, other: active.id, otherPercent: active.active }, "skills");
        else if (me.active >= 90) add(4, "veryActive", "good", { who: me.id, percent: me.active }, "skills");
      }
      const others = all.filter((p) => p.id !== me.id).map((p) => [p.id, new Map(buffUptimes(m, p.id).map((b) => [b.id, b.percent]))]);
      let gap = null;
      for (const buff of buffUptimes(m, me.id)) {
        for (const [id, ups] of others) {
          const diff = (ups.get(buff.id) || 0) - buff.percent;
          if (diff >= 15 && ups.get(buff.id) >= 40 && (!gap || diff > gap.diff)) gap = { diff, buff, id, other: ups.get(buff.id) };
        }
      }
      if (gap) add(gap.diff * 0.25, "buffGap", "bad", { who: me.id, buff: gap.buff.track, percent: gap.buff.percent, other: gap.id, otherPercent: gap.other }, "timeline");
    }
    // A gauge still up when the boss died or the fight ended was not missed.
    const windows = (m.stagger || []).filter((w) => (!m.targetId || !num(w.entity) || num(w.entity) === m.targetId) && (w.result === "break" || !w.ended || w.ended === "reset"));
    if (windows.length) {
      const missed = windows.filter((w) => w.result !== "break");
      if (missed.length) add(5 * missed.length, "staggerMissed", "bad", { count: missed.length, total: windows.length }, "timeline", num(missed[0].start));
      else add(3.5, "staggerAll", "good", { total: windows.length }, "timeline", num(windows[0].start));
    }
    const mine = m.damage.filter((r) => r.actorId === focusId).sort((a, b) => b.dmg - a.dmg)[0];
    if (me && mine && me.damage > 0) add(0.5, "topSkill", "info", { who: me.id, code: mine.code, name: mine.name, percent: (mine.dmg / me.damage) * 100 }, "skills");
    if (m.timed && total > 0 && m.durationMs > 60_000) {
      const part = strongest(m, 30_000);
      const inPart = players(m, part.from, part.to).reduce((sum, p) => sum + p.damage, 0);
      add(0.4, "strongest", "info", { from: part.from, to: part.to, dps: inPart / ((part.to - part.from) / 1000) }, "timeline", part.from);
    }
    return found.sort((a, b) => b.weight - a.weight).slice(0, 3);
  };

  // Two fights of the same player. A skill is matched by name: its codes
  // differ by level and specialisation.
  const compareFights = (a, b, meA, meB) => {
    const side = (m, id) => {
      const all = players(m);
      const me = all.find((p) => p.id === id) || null;
      const seconds = Math.max(1, m.durationMs / 1000);
      const skills = new Map();
      for (const r of m.damage) {
        if (r.actorId !== id) continue;
        const s = skills.get(r.name) || { name: r.name, code: r.code, dps: 0, hits: 0 };
        s.dps += r.dmg / seconds;
        s.hits += (r.hits / seconds) * 60;
        skills.set(r.name, s);
      }
      return { durationMs: m.durationMs, me, groupDps: all.reduce((s, p) => s + p.dps, 0), deaths: m.deaths ? m.deaths.length : null, skills };
    };
    const [x, y] = [side(a, meA), side(b, meB)];
    const names = new Set([...x.skills.keys(), ...y.skills.keys()]);
    const skills = [...names].map((name) => ({ name, code: (x.skills.get(name) || y.skills.get(name)).code, a: x.skills.get(name) || null, b: y.skills.get(name) || null,
      diff: (x.skills.get(name)?.dps || 0) - (y.skills.get(name)?.dps || 0) })).sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff));
    return { a: x, b: y, skills };
  };

  const api = { build, players, curve, strongest, deathCosts, buffUptimes, findings, compareFights, activity, segments };
  root.bbFightReport = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
