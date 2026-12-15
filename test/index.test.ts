import { exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { APP_NAME } from "../src/app-name";
import { CATEGORIES } from "../src/catalog";
import { resetDatabase, type SeedChannel, seed } from "./seed";

const LATEST = "2026-12-15";
const WEEK_AGO = "2026-12-08";
const MID_MUSIC = `UC${"3".padStart(22, "0")}`;

const CHANNELS: SeedChannel[] = [
	{
		youtubeId: `UC${"1".padStart(22, "0")}`,
		category: "music",
		title: "Loud Records",
		snapshots: {
			[LATEST]: { subscribers: 20_000_000, views: 5_000_000_000 },
			[WEEK_AGO]: { subscribers: 19_900_000, views: 4_990_000_000 },
		},
	},
	{
		youtubeId: `UC${"2".padStart(22, "0")}`,
		category: "music",
		title: "Quiet Tunes",
		snapshots: {
			[LATEST]: { subscribers: null, views: 9_000_000_000 },
			[WEEK_AGO]: { subscribers: null, views: 8_900_000_000 },
		},
	},
	{
		youtubeId: MID_MUSIC,
		category: "music",
		title: "Mid Music",
		snapshots: {
			[LATEST]: { subscribers: 30_000_000, views: 1_000_000_000 },
			[WEEK_AGO]: { subscribers: 29_000_000, views: 500_000_000 },
		},
	},
	{
		youtubeId: `UC${"4".padStart(22, "0")}`,
		category: "news",
		title: "Evening Bulletin",
		snapshots: { [LATEST]: { subscribers: 5_000_000, views: 2_000_000_000 } },
	},
];

const BY_SUBSCRIBERS = ["Mid Music", "Loud Records", "Quiet Tunes"];

function get(path: string) {
	return exports.default.fetch(`https://example.com${path}`);
}

function order(body: string, titles: string[]) {
	return [...titles].sort((a, b) => body.indexOf(a) - body.indexOf(b));
}

beforeEach(async () => {
	await resetDatabase();
});

describe("GET /", () => {
	it("shows each category's top channels and the date of the stats", async () => {
		await seed(CHANNELS);

		const res = await get("/");

		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toMatch(/^text\/html/);
		expect(res.headers.get("cache-control")).toBe(
			"public, max-age=300, s-maxage=3600",
		);
		const body = await res.text();
		expect(body).toMatch(/^<!DOCTYPE html>/i);
		expect(body).toContain(`<title>${APP_NAME}</title>`);
		for (const { slug, name } of CATEGORIES) {
			expect(body).toContain(`href="/c/${slug}"`);
			expect(body).toContain(name);
		}
		expect(order(body, BY_SUBSCRIBERS)).toEqual(BY_SUBSCRIBERS);
		expect(body).toContain("Evening Bulletin");
		expect(body).toContain("Dec 15, 2026");
	});

	it("says that no stats exist yet when the database is empty", async () => {
		const res = await get("/");

		expect(res.status).toBe(200);
		expect(await res.text()).toContain("No stats yet");
	});
});

describe("GET /c/:category", () => {
	it("ranks the category's channels by subscribers by default", async () => {
		await seed(CHANNELS);

		const res = await get("/c/music");

		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe(
			"public, max-age=300, s-maxage=3600",
		);
		const body = await res.text();
		expect(order(body, BY_SUBSCRIBERS)).toEqual(BY_SUBSCRIBERS);
		expect(body).not.toContain("Evening Bulletin");
		expect(body).toContain(
			`href="https://www.youtube.com/channel/${MID_MUSIC}"`,
		);
		expect(body).toContain(">30M<");
		expect(body).toContain(">Hidden<");
		expect(body).toContain(">+500M<");
	});

	it.each([
		["views", ["Quiet Tunes", "Loud Records", "Mid Music"]],
		["growth", ["Mid Music", "Quiet Tunes", "Loud Records"]],
		["bogus", BY_SUBSCRIBERS],
	])("ranks by %s when asked", async (sort, expected) => {
		await seed(CHANNELS);

		const body = await (await get(`/c/music?sort=${sort}`)).text();

		expect(order(body, expected)).toEqual(expected);
	});

	it("explains missing 7-day gains before a week of stats exists", async () => {
		await seed(
			CHANNELS.map((channel) => ({
				...channel,
				snapshots: {
					[LATEST]: channel.snapshots[LATEST] ?? { subscribers: 1, views: 1 },
				},
			})),
		);

		const body = await (await get("/c/music?sort=growth")).text();

		expect(body).toContain("available after 7 days of data");
		expect(body).not.toContain(">+");
	});

	it("says that no stats exist yet when the database is empty", async () => {
		const res = await get("/c/comedy");

		expect(res.status).toBe(200);
		expect(await res.text()).toContain("No stats yet");
	});

	it("returns a 404 page for an unknown category", async () => {
		const res = await get("/c/nope");

		expect(res.status).toBe(404);
		expect(res.headers.get("content-type")).toMatch(/^text\/html/);
		expect(await res.text()).toContain("Page not found");
	});
});

describe("unknown paths", () => {
	it("return the 404 page", async () => {
		const res = await get("/nope");

		expect(res.status).toBe(404);
		expect(await res.text()).toContain("Page not found");
	});
});

describe("GET /health", () => {
	it("reports ok", async () => {
		const res = await exports.default.fetch("https://example.com/health");

		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toMatch(/^application\/json/);
		expect(await res.json()).toEqual({ ok: true });
	});
});
