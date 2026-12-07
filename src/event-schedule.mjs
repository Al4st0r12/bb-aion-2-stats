export const eventTimeZones = {
  eu: { name: "EUROPA", zone: "Europe/Berlin" },
  nae: { name: "NA OST", zone: "America/New_York" },
  naw: { name: "NA WEST", zone: "America/Los_Angeles" },
  la: { name: "SÜDAMERIKA", zone: "America/Sao_Paulo" },
  as: { name: "ASIEN", zone: "Asia/Seoul" }
};

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const siegeDays = new Set([4, 6]);

function hourlyEvent(now, minute, name) {
  const offset = minute * 60_000;
  const lastStart = Math.floor((now.getTime() - offset) / HOUR_MS) * HOUR_MS + offset;
  const activeUntil = lastStart + 180_000;
  const active = now.getTime() >= lastStart && now.getTime() < activeUntil;
  const startsAt = active ? lastStart : lastStart + HOUR_MS;
  const target = active ? activeUntil : startsAt;
  return { name: name, phase: active ? "active" : "upcoming", startsAtMs: startsAt, targetMs: target };
}

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const value = function(type) { return parts.find(function(part) { return part.type === type; })?.value || "0"; };
  return {
    year: Number(value("year")), month: Number(value("month")), day: Number(value("day")),
    weekday: value("weekday"), hour: Number(value("hour")), minute: Number(value("minute")),
    second: Number(value("second"))
  };
}

function localTimeAsDate(year, month, day, hour, minute, timeZone) {
  const desiredWallTime = Date.UTC(year, month - 1, day, hour, minute);
  let guess = desiredWallTime;
  for (let attempt = 0; attempt < 4; attempt++) {
    const actual = zonedParts(new Date(guess), timeZone);
    const actualWallTime = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, actual.second);
    const correction = desiredWallTime - actualWallTime;
    guess += correction;
    if (correction === 0) break;
  }
  return new Date(guess);
}

function nextArtifactSiege(now, timeZone) {
  const localNow = zonedParts(now, timeZone);
  const localMidnightAsUtc = Date.UTC(localNow.year, localNow.month - 1, localNow.day);
  for (let offset = 0; offset <= 7; offset++) {
    const localDate = new Date(localMidnightAsUtc + offset * DAY_MS);
    if (!siegeDays.has(localDate.getUTCDay())) continue;
    const candidate = localTimeAsDate(
      localDate.getUTCFullYear(), localDate.getUTCMonth() + 1, localDate.getUTCDate(), 21, 0, timeZone
    );
    if (candidate.getTime() > now.getTime()) return candidate;
  }
  throw new Error("Der nächste Artefaktkampf konnte nicht berechnet werden.");
}

export function getEventSchedule(rawRegion, now) {
  const region = eventTimeZones[rawRegion] ? rawRegion : "eu";
  const selected = eventTimeZones[region];
  const current = now || new Date();
  const abyss = nextArtifactSiege(current, selected.zone);
  return {
    region: region,
    regionName: selected.name,
    timeZone: selected.zone,
    scheduleOnly: true,
    shugo: hourlyEvent(current, 0, "SHUGO-FESTIVAL"),
    invasion: hourlyEvent(current, 30, "DIMENSIONSÜBERFALL"),
    abyss: { name: "ABYSS-ARTEFAKTKAMPF", phase: "upcoming", startsAtMs: abyss.getTime(), targetMs: abyss.getTime() }
  };
}
