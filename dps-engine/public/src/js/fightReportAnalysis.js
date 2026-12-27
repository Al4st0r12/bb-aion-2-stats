// Pure calculations shared by the local fight report and encounter details.
// Every value comes from the saved fight record. Missing data stays missing.
(function (root) {
  const finite = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

  const parseSegments = (raw) => String(raw || "")
    .split(";")
    .map((entry) => entry.split(","))
    .map((parts) => ({ start: Number(parts[0]), end: Number(parts[1]), stacks: Number(parts[2]) || 0 }))
    .filter((segment) => Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start);

  const unionDuration = (segments, durationMs) => {
    const duration = Math.max(0, finite(durationMs));
    if (!duration) return 0;
    const ordered = segments
      .map((segment) => ({
        start: Math.max(0, Math.min(duration, finite(segment.start))),
        end: Math.max(0, Math.min(duration, finite(segment.end))),
      }))
      .filter((segment) => segment.end > segment.start)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    let total = 0;
    let start = null;
    let end = null;
    for (const segment of ordered) {
      if (start === null) {
        start = segment.start;
        end = segment.end;
      } else if (segment.start <= end) {
        end = Math.max(end, segment.end);
      } else {
        total += end - start;
        start = segment.start;
        end = segment.end;
      }
    }
    return start === null ? 0 : total + end - start;
  };

  const buffUptime = (buffs, actors, durationMs) => {
    const duration = Math.max(0, finite(durationMs));
    const actorIds = new Set((Array.isArray(actors) ? actors : []).map((actor) => finite(actor?.actorId)).filter((id) => id > 0));
    const grouped = new Map();
    for (const track of Array.isArray(buffs) ? buffs : []) {
      const actorId = finite(track?.on);
      const id = finite(track?.id);
      if (!actorIds.has(actorId) || id <= 0) continue;
      const key = `${actorId}:${id}`;
      const group = grouped.get(key) || { actorId, id, passive: false, segments: [], fallbackMs: 0 };
      if (track.passive) group.passive = true;
      const segments = parseSegments(track.segs);
      if (segments.length) group.segments.push(...segments);
      else group.fallbackMs = Math.max(group.fallbackMs, finite(track.up));
      grouped.set(key, group);
    }
    return [...grouped.values()].map((group) => {
      const uptimeMs = duration <= 0 ? 0 : group.passive ? duration
        : group.segments.length ? unionDuration(group.segments, duration)
          : Math.min(duration, group.fallbackMs);
      return { actorId: group.actorId, id: group.id, uptimeMs, percent: duration > 0 ? (uptimeMs / duration) * 100 : null };
    }).filter((row) => row.uptimeMs > 0)
      .sort((a, b) => a.actorId - b.actorId || b.uptimeMs - a.uptimeMs || a.id - b.id);
  };

  const activeBuffsAt = (buffs, actorId, timeMs) => {
    const target = finite(actorId);
    const time = finite(timeMs);
    const active = new Map();
    for (const track of Array.isArray(buffs) ? buffs : []) {
      if (finite(track?.on) !== target || finite(track?.id) <= 0) continue;
      const segments = parseSegments(track.segs);
      const isActive = !!track.passive || segments.some((segment) => segment.stacks > 0 && segment.start <= time && time < segment.end);
      if (isActive && !active.has(finite(track.id))) active.set(finite(track.id), track);
    }
    return [...active.values()].sort((a, b) => finite(a.id) - finite(b.id));
  };

  const damageContributions = (details, actors) => {
    const totals = new Map();
    for (const skill of Array.isArray(details?.skills) ? details.skills : []) {
      const actorId = finite(skill?.actorId);
      if (actorId > 0) totals.set(actorId, (totals.get(actorId) || 0) + Math.max(0, finite(skill?.dmg)));
    }
    const rows = (Array.isArray(actors) ? actors : []).map((actor) => ({
      actorId: finite(actor?.actorId),
      damage: totals.get(finite(actor?.actorId)) || 0,
    })).filter((row) => row.actorId > 0);
    const total = rows.reduce((sum, row) => sum + row.damage, 0);
    return rows.map((row) => ({ ...row, sharePct: total > 0 ? row.damage / total * 100 : 0 }))
      .sort((a, b) => b.damage - a.damage || a.actorId - b.actorId);
  };

  root.bbFightReportAnalysis = { parseSegments, unionDuration, buffUptime, activeBuffsAt, damageContributions };
})(globalThis);
