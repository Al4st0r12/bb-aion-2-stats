// Local, conservative summaries built only from values already stored with a fight.
function personalMedianBenchmark(current, fights, minimumSamples = 3) {
  if (!current || current.isLive || current.isTrain || !current.myCertain || !current.myName
    || Number(current.durationMs) <= 0 || Number(current.myDamage) <= 0) return null;
  const samePlayer = (fight) => fight.myName === current.myName
    && Number(fight.myServer) === Number(current.myServer);
  const previous = (Array.isArray(fights) ? fights : []).filter((fight) => {
    return fight.id !== current.id && !fight.isLive && !fight.isTrain && fight.myCertain === true
      && samePlayer(fight) && Number(fight.mobCode) === Number(current.mobCode)
      && Number(fight.dungeonId) === Number(current.dungeonId)
      && Number(fight.startTimeMs) < Number(current.startTimeMs)
      && Number(fight.durationMs) > 0 && Number(fight.myDamage) > 0;
  }).sort((a, b) => Number(b.startTimeMs) - Number(a.startTimeMs)).slice(0, 10)
    .map((fight) => Number(fight.myDamage) * 1000 / Number(fight.durationMs))
    .filter(Number.isFinite);
  if (previous.length < Math.max(3, minimumSamples)) return null;
  const sorted = previous.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  const dps = Number(current.myDamage) * 1000 / Number(current.durationMs);
  return Number.isFinite(median) && median > 0 && Number.isFinite(dps)
    ? { median, dps, deltaPercent: ((dps - median) / median) * 100, samples: previous.length }
    : null;
}

// Dungeon runs aren't directly marked in saved records. This groups only
// confirmed-character dungeon fights, split by tier and a visible idle gap.
function groupDungeonSessions(fights, { gapMs = 30 * 60_000 } = {}) {
  const ordered = (Array.isArray(fights) ? fights : [])
    .filter((fight) => !fight.isLive && !fight.isTrain && fight.myCertain === true && fight.myName
      && Number(fight.dungeonId) > 0 && Number(fight.durationMs) > 0 && Number(fight.startTimeMs) > 0)
    .slice().sort((a, b) => Number(a.startTimeMs) - Number(b.startTimeMs));
  const sessions = [];
  const activeByKey = new Map();
  for (const fight of ordered) {
    const tier = Number(fight.dungeonTier) || 0;
    const key = [Number(fight.dungeonId), tier, fight.myName, Number(fight.myServer) || 0].join("|");
    const end = Number(fight.startTimeMs) + Number(fight.durationMs);
    let session = activeByKey.get(key);
    if (!session || Number(fight.startTimeMs) - session.endMs > gapMs) {
      session = {
        key, dungeonId: Number(fight.dungeonId), dungeonTier: tier, character: fight.myName,
        server: Number(fight.myServer) || 0, startMs: Number(fight.startTimeMs), endMs: end,
        combatMs: 0, kills: 0, wipes: 0, attempts: 0, damage: 0, myDamage: 0, fights: []
      };
      sessions.push(session);
      activeByKey.set(key, session);
    }
    session.endMs = Math.max(session.endMs, end);
    session.combatMs += Number(fight.durationMs);
    session.attempts += 1;
    if (fight.outcome === "kill") session.kills += 1;
    if (fight.outcome === "wipe") session.wipes += 1;
    session.damage += Math.max(0, Number(fight.totalDamage) || 0);
    session.myDamage += Math.max(0, Number(fight.myDamage) || 0);
    session.fights.push(fight);
  }
  return sessions;
}

function observedBossMarkers(windows, killed, durationMs) {
  const duration = Number(durationMs);
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const markers = (Array.isArray(windows) ? windows : []).flatMap((window) => {
    const startMs = Number(window?.start);
    const endMs = Number(window?.end);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs < 0 || endMs < startMs) return [];
    return [{ type: "stagger", startMs, endMs: Math.min(duration, endMs), broken: String(window.result || window.ended || "").toLowerCase().includes("break") }];
  });
  if (killed === true) markers.push({ type: "defeat", startMs: duration, endMs: duration, broken: false });
  return markers;
}

globalThis.BBFightInsights = Object.freeze({ groupDungeonSessions, personalMedianBenchmark, observedBossMarkers });
