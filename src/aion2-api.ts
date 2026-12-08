export type AionRegion = "eu" | "nae" | "naw" | "la" | "as";
export type AionLanguage = "de" | "en";

function normalizeLanguage(value: string | undefined): AionLanguage {
	return value === "en" ? "en" : "de";
}

function localeTag(language: AionLanguage): string {
	return language === "en" ? "en-US" : "de-DE";
}

export type CharacterStats = {
	name: string;
	region: AionRegion;
	language: AionLanguage;
	serverName: string;
	className: string;
	level: number;
	combatPower: number;
	gearScore: number;
	profileImageUrl?: string;
	characterId: string;
	serverId: string;
	equipmentAvailable: boolean;
	equipment: EquippedItem[];
};

export type EquippedItem = {
	id: string;
	slotPos: number | null;
	slotPosName: string;
	name: string;
	grade: string;
	enchantLevel: number;
	exceedLevel: number;
	itemLevel?: number;
	iconUrl?: string;
};

export type EquipmentDetailLine = {
	name: string;
	value?: string;
	minValue?: string;
	extra?: string;
	iconUrl?: string;
};

export type EquipmentItemDetails = {
	mainStats: EquipmentDetailLine[];
	subStats: EquipmentDetailLine[];
	magicStones: EquipmentDetailLine[];
	godStones: EquipmentDetailLine[];
	subSkills: EquipmentDetailLine[];
	soulBindRate?: string;
};

export type JsonRequestOptions = { timeoutMs?: number; attempts?: number };

export type ProfileIssue = "missing-name" | "not-found" | "ambiguous" | "rate-limited" | "connection" | "timeout" | "unavailable" | "incomplete" | "rejected";

export class ProfileLookupError extends Error {
	constructor(readonly issue: ProfileIssue, message: string) {
		super(message);
	}
}

type FetchedProfile = { stats: CharacterStats; fetchedAt: number };

type SearchResult = {
	characterId?: string;
	name?: string;
	serverId?: number | string;
	serverName?: string;
	region?: string;
};

type SearchResponse = {
	list?: SearchResult[];
	pagination?: {
		page?: number | string;
		size?: number | string;
		total?: number | string;
		endPage?: number | string;
	};
};

type ServerListResponse = {
	serverList?: Array<{
		serverId?: number | string;
		serverName?: string;
	}>;
};

type CharacterResponse = {
	profile?: {
		characterName?: string;
		serverName?: string;
		className?: string;
		characterLevel?: number;
		combatPower?: number;
		profileImage?: string;
		serverId?: number | string;
	};
	stat?: {
		statList?: Array<{
			type?: string;
			name?: string;
			value?: number | string;
		}>;
	};
};

type EquipmentResponse = {
	equipmentList?: unknown[];
	equipment?: { equipmentList?: unknown[] };
	data?: { equipmentList?: unknown[]; equipment?: { equipmentList?: unknown[] } };
};

const USER_AGENT = "BBAION2StatsDesktop/1.5.2 (read-only public profile display)";
const CACHE_TTL_MS = 60_000;
const SERVER_CACHE_TTL_MS = 30 * 60_000;
const responseCache = new Map<string, { expiresAt: number; value: FetchedProfile }>();
const inFlight = new Map<string, Promise<FetchedProfile>>();
const serverListCache = new Map<string, { expiresAt: number; value: Map<string, string> }>();
const serverListInFlight = new Map<string, Promise<Map<string, string>>>();
const equipmentDetailCache = new Map<string, { expiresAt: number; value: EquipmentItemDetails }>();
const equipmentDetailInFlight = new Map<string, Promise<EquipmentItemDetails>>();

function stripMarkup(value: string): string {
	return value.replace(/<[^>]*>/g, "").trim();
}

	async function getJson<T extends object>(url: URL, profileRequest = false, options: JsonRequestOptions = {}): Promise<T> {
	let response: Response | null = null;
	let requestError: unknown = null;
	const timeoutMs = Math.min(15_000, Math.max(1_000, Math.round(options.timeoutMs || 15_000)));
	const attempts = Math.min(2, Math.max(1, Math.round(options.attempts || 2)));
	for (let attempt = 0; attempt < attempts; attempt += 1) {
		response = null;
		requestError = null;
		try {
			response = await fetch(url, {
				headers: { Accept: "application/json", "User-Agent": USER_AGENT },
				signal: AbortSignal.timeout(timeoutMs),
			});
		} catch (error) {
			requestError = error;
		}
		if (attempt < attempts - 1 && (requestError || (response && response.status >= 500))) {
			await new Promise((resolve) => setTimeout(resolve, 650));
			continue;
		}
		break;
	}
	if (requestError || !response) {
		if (requestError instanceof Error && (requestError.name === "TimeoutError" || requestError.name === "AbortError")) {
			throw new ProfileLookupError("timeout", "AION 2 hat nicht rechtzeitig geantwortet. Der letzte erfolgreiche Stand bleibt gespeichert; versuche es später erneut.");
		}
		throw new ProfileLookupError("connection", "Die Verbindung zu AION 2 konnte nicht hergestellt werden. Prüfe deine Internetverbindung; der letzte erfolgreiche Stand bleibt gespeichert.");
	}
	if (response.status === 429) {
		throw new ProfileLookupError("rate-limited", "AION 2 erhält gerade zu viele Anfragen. Warte etwas oder stelle ein längeres Abfrageintervall ein.");
	}
	if (response.status === 404 && profileRequest) {
		throw new ProfileLookupError("not-found", "Das gewählte Profil ist nicht mehr abrufbar. Prüfe Name, Region, Server und ob das Profil öffentlich ist.");
	}
	if (response.status === 404 || response.status >= 500) {
		throw new ProfileLookupError("unavailable", "Der Profildienst von AION 2 antwortet mit HTTP " + response.status + ". Versuche es später erneut.");
	}
	if (!response.ok) {
		throw new ProfileLookupError("rejected", "AION 2 hat die Anfrage abgelehnt (HTTP " + response.status + "). Prüfe Region und Server.");
	}
	try {
		const payload: unknown = await response.json();
		if (payload !== null && typeof payload === "object" && !Array.isArray(payload)) return payload as T;
	} catch (error) {
		if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
			throw new ProfileLookupError("timeout", "Die Antwort von AION 2 konnte nicht rechtzeitig geladen werden. Versuche es in Kürze erneut.");
		}
	}
	throw new ProfileLookupError("unavailable", "Der Profildienst von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.");
}

function normalizeRegion(region: string): AionRegion {
	const valid: AionRegion[] = ["eu", "nae", "naw", "la", "as"];
	return valid.includes(region as AionRegion) ? (region as AionRegion) : "eu";
}

function publicImageUrl(value?: string): string | undefined {
	if (!value) return undefined;
	try {
		const url = new URL(value);
		if (url.protocol !== "https:" ||
			(url.hostname !== "profileimg.plaync.com" && !url.hostname.endsWith(".playnccdn.com"))) return undefined;
		return url.href;
	} catch {
		return undefined;
	}
}

function asRecord(value: unknown): Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value)
		? value as Record<string, unknown> : {};
}

function stringValue(value: unknown): string | undefined {
	if (typeof value === "string" && value.trim()) return value.trim();
	if (typeof value === "number" && Number.isFinite(value)) return String(value);
	return undefined;
}

function numberValue(value: unknown): number | undefined {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string" && value.trim()) {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return undefined;
}

function imageValue(value: unknown): string | undefined {
	const candidate = typeof value === "string" ? value : stringValue(asRecord(value).url);
	return publicImageUrl(candidate);
}

function parseEquippedItem(value: unknown): EquippedItem | undefined {
	const item = asRecord(value);
	const name = stringValue(item.name);
	if (!name) return undefined;
	return {
		id: stringValue(item.id ?? item.itemId) ?? "",
		slotPos: numberValue(item.slotPos) ?? null,
		slotPosName: stringValue(item.slotPosName ?? item.slotName) ?? "Ausrüstung",
		name,
		grade: stringValue(item.gradeName ?? item.grade) ?? "",
		enchantLevel: numberValue(item.enchantLevel) ?? 0,
		exceedLevel: numberValue(item.exceedLevel) ?? numberValue(item.exceedEnchantLevel) ?? 0,
		itemLevel: numberValue(item.itemLevel ?? item.level),
		iconUrl: imageValue(item.icon ?? item.iconUrl),
	};
}

function detailLines(value: unknown): EquipmentDetailLine[] {
	if (!Array.isArray(value)) return [];
	return value.flatMap((entry): EquipmentDetailLine[] => {
		const row = asRecord(entry);
		const name = stringValue(row.name ?? row.desc ?? row.statName ?? row.type ?? row.id);
		if (!name) return [];
		const result: EquipmentDetailLine = { name };
		const statValue = stringValue(row.value ?? row.level);
		const minimum = stringValue(row.minValue);
		const extra = stringValue(row.extra);
		if (statValue) result.value = statValue;
		if (minimum) result.minValue = minimum;
		if (extra) result.extra = extra;
		result.iconUrl = imageValue(row.icon ?? row.iconUrl);
		return [result];
	});
}

function parseEquipmentDetails(payload: unknown): EquipmentItemDetails {
	const root = asRecord(payload);
	const data = asRecord(root.data);
	const nested = root.item ?? root.equipmentItem ?? root.detail ?? data.item ?? data.equipmentItem ?? data.detail ?? root.data ?? payload;
	const item = asRecord(nested);
	return {
		mainStats: detailLines(item.mainStats ?? item.mainStatList ?? item.statList),
		subStats: detailLines(item.subStats ?? item.subStatList),
		magicStones: detailLines(item.magicStoneStat ?? item.magicStones ?? item.magicStoneList),
		godStones: detailLines(item.godStoneStat ?? item.godStones ?? item.godStoneList),
		subSkills: detailLines(item.subSkills ?? item.subSkillList),
		soulBindRate: stringValue(item.soulBindRate),
	};
}

async function loadServerIds(region: AionRegion): Promise<Map<string, string>> {
	const cached = serverListCache.get(region);
	if (cached && cached.expiresAt > Date.now()) return cached.value;

	const existing = serverListInFlight.get(region);
	if (existing) return existing;

	const url = new URL("https://aion2.plaync.com/en-us/api/gameinfo/servers");
	url.search = new URLSearchParams({ region, lang: "en-US" }).toString();
	const pending = getJson<ServerListResponse>(url)
		.then((response) => {
			if (!Array.isArray(response.serverList)) {
				throw new ProfileLookupError("unavailable", "Die offizielle AION-2-Serverliste konnte nicht gelesen werden.");
			}
			const servers = new Map<string, string>();
			for (const server of response.serverList) {
				const name = typeof server.serverName === "string" ? stripMarkup(server.serverName) : "";
				const id = stringValue(server.serverId);
				if (name && id) servers.set(name.toLocaleLowerCase(), id);
			}
			serverListCache.set(region, { expiresAt: Date.now() + SERVER_CACHE_TTL_MS, value: servers });
			return servers;
		})
		.finally(() => serverListInFlight.delete(region));
	serverListInFlight.set(region, pending);
	return pending;
}

async function resolveServerId(serverName: string, region: AionRegion): Promise<string | undefined> {
	const cleanServerName = serverName.trim();
	if (!cleanServerName) return undefined;
	try {
		const servers = await loadServerIds(region);
		return servers.get(cleanServerName.toLocaleLowerCase());
	} catch {
		// If server metadata is temporarily unavailable, continue with the normal character search.
		return undefined;
	}
}

async function searchCharacters(
	characterName: string,
	serverName: string,
	region: AionRegion,
	language: AionLanguage,
	serverId?: string,
): Promise<SearchResult[]> {
	const exactName = characterName.toLocaleLowerCase();
	const exactServer = serverName.trim().toLocaleLowerCase();
	const results: SearchResult[] = [];
	const firstUrl = new URL("https://api-search.plaync.com/aion2global/search/v2/character");
	const baseParams = { keyword: characterName, region, localeInfo: localeTag(language), size: "100" };
	const firstParams = new URLSearchParams({ ...baseParams, page: "1" });
	if (serverId) firstParams.set("serverId", serverId);
	firstUrl.search = firstParams.toString();
	const firstResponse = await getJson<SearchResponse>(firstUrl);
	if (firstResponse.list != null && !Array.isArray(firstResponse.list)) {
		throw new ProfileLookupError("unavailable", "Die Charaktersuche von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.");
	}
	results.push(...(firstResponse.list ?? []));

	const isTargetFound = () => results.some((result) =>
		typeof result?.name === "string" &&
		stripMarkup(result.name).toLocaleLowerCase() === exactName &&
		(!exactServer || (typeof result.serverName === "string" && result.serverName.toLocaleLowerCase() === exactServer)));
	const endPage = Math.max(1, numberValue(firstResponse.pagination?.endPage) ?? 1);
	const maxPages = Math.min(endPage, 20);
	for (let page = 2; page <= maxPages && !isTargetFound(); page += 1) {
		const pageUrl = new URL("https://api-search.plaync.com/aion2global/search/v2/character");
		const pageParams = new URLSearchParams({ ...baseParams, page: String(page) });
		if (serverId) pageParams.set("serverId", serverId);
		pageUrl.search = pageParams.toString();
		const pageResponse = await getJson<SearchResponse>(pageUrl);
		if (pageResponse.list != null && !Array.isArray(pageResponse.list)) {
			throw new ProfileLookupError("unavailable", "Die Charaktersuche von AION 2 hat eine ungültige Antwort gesendet. Versuche es später erneut.");
		}
		results.push(...(pageResponse.list ?? []));
	}
	return results;
}

async function lookupUncached(characterName: string, server: string, region: AionRegion, language: AionLanguage): Promise<CharacterStats> {
	const serverId = await resolveServerId(server, region);
	let searchResults = await searchCharacters(characterName, server, region, language, serverId);
	let nameMatches = searchResults.filter((result) => typeof result?.name === "string" &&
		stripMarkup(result.name).toLocaleLowerCase() === characterName.toLocaleLowerCase());
	let exactMatches = nameMatches.filter((result) => {
		if (typeof result.characterId !== "string" || !result.characterId || !result.serverId || typeof result.serverName !== "string" || !result.serverName) return false;
		return !server || result.serverName.toLocaleLowerCase() === server.toLocaleLowerCase();
	});
	if (exactMatches.length === 0 && serverId) {
		// A server-filtered response is authoritative for the target; a global search provides useful alternate-server hints.
		searchResults = await searchCharacters(characterName, "", region, language);
		nameMatches = searchResults.filter((result) => typeof result?.name === "string" &&
			stripMarkup(result.name).toLocaleLowerCase() === characterName.toLocaleLowerCase());
		exactMatches = nameMatches.filter((result) => {
			if (typeof result.characterId !== "string" || !result.characterId || !result.serverId || typeof result.serverName !== "string" || !result.serverName) return false;
			return !server || result.serverName.toLocaleLowerCase() === server.toLocaleLowerCase();
		});
	}

	if (exactMatches.length === 0) {
		const availableServers = [...new Set(nameMatches.map((match) => match.serverName).filter((name): name is string => typeof name === "string" && name.length > 0))];
		if (server && availableServers.length > 0) {
			throw new ProfileLookupError("not-found", `„${characterName}“ wurde gefunden, aber nicht auf Server „${server}“. Verfügbare Server: ${availableServers.join(", ")}.`);
		}
		throw new ProfileLookupError("not-found", server
			? `Charakter „${characterName}“ wurde auf ${server} (${region.toUpperCase()}) nicht gefunden. Prüfe Schreibweise und Server; das Profil muss öffentlich sein.`
			: `Charakter „${characterName}“ wurde in ${region.toUpperCase()} nicht gefunden. Prüfe Schreibweise und ob das Profil öffentlich ist.`);
	}
	if (exactMatches.length > 1) {
		const servers = [...new Set(exactMatches.map((match) => match.serverName))].join(", ");
		throw new ProfileLookupError("ambiguous", `Der Name „${characterName}“ ist mehrfach vorhanden. Trage den Server ein: ${servers}.`);
	}

	const match = exactMatches[0];
	let characterId: string;
	try {
		characterId = decodeURIComponent(match.characterId!);
	} catch {
		throw new ProfileLookupError("unavailable", "Die Charaktersuche lieferte eine ungültige Profilkennung. Versuche es später erneut.");
	}
	const infoUrl = new URL("https://aion2.plaync.com/api/character/info");
	infoUrl.search = new URLSearchParams({
		region,
		lang: localeTag(language),
		characterId,
		serverId: String(match.serverId),
	}).toString();
	const character = await getJson<CharacterResponse>(infoUrl, true);
	const profile = character.profile;
	if (!profile || typeof profile.combatPower !== "number" || !Number.isFinite(profile.combatPower)) {
		throw new ProfileLookupError("incomplete", "Im öffentlichen Profil fehlt die Kampfkraft. Versuche es später erneut.");
	}
	const statList = character.stat?.statList;
	const itemLevel = Array.isArray(statList) ? statList.find((stat) => stat?.type === "ItemLevel" ||
		(typeof stat?.name === "string" && stat.name.toLowerCase().includes("item level")))?.value : undefined;
	const gearScore = typeof itemLevel === "string" && itemLevel.trim() ? Number(itemLevel) : itemLevel;
	if (typeof gearScore !== "number" || !Number.isFinite(gearScore)) {
		throw new ProfileLookupError("incomplete", "Im öffentlichen Profil fehlt das Item-Level. Versuche es später erneut.");
	}

	let equipmentAvailable = false;
	let equipment: EquippedItem[] = [];
	const equipmentUrl = new URL("https://aion2.plaync.com/api/character/equipment");
	equipmentUrl.search = new URLSearchParams({
		region,
		lang: localeTag(language),
		characterId,
		serverId: String(match.serverId),
	}).toString();
	try {
		const response = await getJson<EquipmentResponse>(equipmentUrl);
		const outer = asRecord(response);
		const nested = asRecord(outer.equipment);
		const data = asRecord(outer.data);
		const nestedData = asRecord(data.equipment);
		const rows = Array.isArray(outer.equipmentList) ? outer.equipmentList
			: Array.isArray(nested.equipmentList) ? nested.equipmentList
				: Array.isArray(data.equipmentList) ? data.equipmentList
					: Array.isArray(nestedData.equipmentList) ? nestedData.equipmentList : undefined;
		if (rows) {
			equipmentAvailable = true;
			equipment = rows.map(parseEquippedItem).filter((item): item is EquippedItem => item !== undefined)
				.sort((left, right) => (left.slotPos ?? Number.MAX_SAFE_INTEGER) - (right.slotPos ?? Number.MAX_SAFE_INTEGER));
		}
	} catch {
		// Kampfkraft und Item-Level bleiben nutzbar, auch wenn der optionale Ausrüstungsabruf ausfällt.
	}

	return {
		name: typeof profile.characterName === "string" && profile.characterName.trim() ? profile.characterName : stripMarkup(match.name!),
		region,
		language,
		serverName: typeof profile.serverName === "string" && profile.serverName.trim() ? profile.serverName : match.serverName!,
		className: typeof profile.className === "string" && profile.className.trim() ? profile.className : "AION 2",
		level: Number(profile.characterLevel) || 0,
		combatPower: profile.combatPower,
		gearScore,
		profileImageUrl: publicImageUrl(profile.profileImage),
		characterId,
		serverId: String(match.serverId),
		equipmentAvailable,
		equipment,
	};
}

export async function lookupEquipmentDetails(stats: CharacterStats, slotPos: number, options: JsonRequestOptions = {}): Promise<EquipmentItemDetails> {
	const item = stats.equipment.find((candidate) => candidate.slotPos === slotPos);
	if (!item || !item.id || !stats.characterId || !stats.serverId) {
		throw new ProfileLookupError("unavailable", "Die Detaildaten für dieses Ausrüstungsteil sind nicht verfügbar.");
	}
	const language = normalizeLanguage(stats.language);
	const key = [language, stats.region, stats.characterId, stats.serverId, item.id, slotPos, item.enchantLevel, item.exceedLevel].join(":");
	const cached = equipmentDetailCache.get(key);
	if (cached && cached.expiresAt > Date.now()) return cached.value;
	const existing = equipmentDetailInFlight.get(key);
	if (existing) return existing;

	const url = new URL("https://aion2.plaync.com/api/character/equipment/item");
	url.search = new URLSearchParams({
		region: stats.region,
		lang: localeTag(language),
		characterId: stats.characterId,
		serverId: stats.serverId,
		id: item.id,
		slotPos: String(slotPos),
		enchantLevel: String(item.enchantLevel),
		exceedLevel: String(item.exceedLevel),
	}).toString();
	const pending = getJson<Record<string, unknown>>(url, false, options).then((response) => parseEquipmentDetails(response))
		.then((details) => {
			equipmentDetailCache.set(key, { expiresAt: Date.now() + 5 * 60_000, value: details });
			if (equipmentDetailCache.size > 128) equipmentDetailCache.delete(equipmentDetailCache.keys().next().value!);
			return details;
		})
		.finally(() => equipmentDetailInFlight.delete(key));
	equipmentDetailInFlight.set(key, pending);
	return pending;
}

export async function lookupCharacter(characterName: string, server: string, rawRegion: string, rawLanguage = "de"): Promise<FetchedProfile> {
	const cleanName = characterName.trim();
	const cleanServer = server.trim();
	const region = normalizeRegion(rawRegion);
	const language = normalizeLanguage(rawLanguage);
	if (!cleanName) throw new ProfileLookupError("missing-name", "Trage in den Einstellungen einen Charakternamen ein.");

	const key = `${language}:${region}:${cleanServer.toLocaleLowerCase()}:${cleanName.toLocaleLowerCase()}`;
	const cached = responseCache.get(key);
	if (cached && cached.expiresAt > Date.now()) return cached.value;

	const existing = inFlight.get(key);
	if (existing) return existing;

	const pending = lookupUncached(cleanName, cleanServer, region, language)
		.then((stats) => {
			const value = { stats, fetchedAt: Date.now() };
			responseCache.set(key, { expiresAt: value.fetchedAt + CACHE_TTL_MS, value });
			return value;
		})
		.finally(() => inFlight.delete(key));
	inFlight.set(key, pending);
	return pending;
}
