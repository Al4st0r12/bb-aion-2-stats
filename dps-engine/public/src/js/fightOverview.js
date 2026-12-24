// A local-only summary of values already present in the fight record.
// Missing source data stays unknown instead of being presented as zero.
(function (root) {
  const number = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  };

  const summarizeFight = ({ details, actors, durationMs = 0, observedDamage = null } = {}) => {
    const data = details && typeof details === "object" ? details : {};
    const actorRows = Array.isArray(actors) ? actors : [];
    const duration = Math.max(number(data.battleTimeMs), number(durationMs));
    const damage = Math.max(0, number(data.totalDmg), number(observedDamage));
    const healRows = Array.isArray(data.healSkills) ? data.healSkills : null;
    const healingKnown = !!healRows?.length;
    const healing = healingKnown ? healRows.reduce((sum, skill) => sum + number(skill?.dmg), 0) : null;
    const damageTakenKnown = actorRows.length > 0 && actorRows.every((actor) =>
      Object.prototype.hasOwnProperty.call(actor || {}, "damageReceived")
      && actor.damageReceived !== null
      && actor.damageReceived !== undefined
      && Number.isFinite(Number(actor.damageReceived)));
    const damageTaken = damageTakenKnown
      ? actorRows.reduce((sum, actor) => sum + Math.max(0, number(actor.damageReceived)), 0)
      : null;
    const deathsKnown = Array.isArray(data.deaths);
    const deaths = deathsKnown
      ? data.deaths
        .filter((death) => death?.tsMs !== null && death?.tsMs !== undefined
          && Number.isFinite(Number(death.tsMs)) && Number(death.tsMs) >= 0)
        .map((death) => ({
          actorId: number(death.actorId),
          tsMs: number(death.tsMs),
          revivedMs: death.revivedMs !== null && death.revivedMs !== undefined
            && Number.isFinite(Number(death.revivedMs)) ? number(death.revivedMs) : null,
        }))
        .sort((a, b) => a.tsMs - b.tsMs)
      : null;

    return {
      durationMs: duration > 0 ? duration : null,
      groupDamage: damage,
      groupDps: duration > 0 ? damage * 1000 / duration : null,
      partyHealing: healing,
      partyHps: healing !== null && duration > 0 ? healing * 1000 / duration : null,
      damageTaken,
      damageTakenDps: damageTaken !== null && duration > 0 ? damageTaken * 1000 / duration : null,
      deathsKnown,
      deaths,
      deathCount: deathsKnown ? deaths.length : null,
    };
  };

  root.bbFightOverview = { summarizeFight };
})(globalThis);
