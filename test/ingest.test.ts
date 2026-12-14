import { applyD1Migrations, reset } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogChannel } from "../src/catalog";
import { ingest } from "../src/ingest";

const API_KEY = "test-api-key";
const DAY_ONE = new Date("2026-12-14T03:00:00Z");
const DAY_ONE_EVENING = new Date("2026-12-14T21:00:00Z");
const DAY_TWO = new Date("2026-12-15T03:00:00Z");

const channelId = (n: number) => `UC${String(n).padStart(22, "0")}`;
const ALPHA = channelId(1);
const BETA = channelId(2);
const CATALOG: CatalogChannel[] = [
	{ youtubeId: ALPHA, category: "news" },
	{ youtubeId: BETA, category: "music" },
];

type Stats = {
	title: string;
	subscribers: number | null;
	views: number;
	videoCount: number;
};

function channelItem(id: string, stats: Stats) {
	const counts = {
		viewCount: String(stats.views),
		videoCount: String(stats.videoCount),
	};
	return {
		kind: "youtube#channel",
		id,
		snippet: {
			title: stats.title,
			customUrl: `@${stats.title.toLowerCase()}`,
			thumbnails: { medium: { url: `https://yt3.ggpht.com/${id}=s240` } },
		},
		statistics:
			stats.subscribers === null
				? { ...counts, hiddenSubscriberCount: true }
				: {
						...counts,
						subscriberCount: String(stats.subscribers),
						hiddenSubscriberCount: false,
					},
	};
}

function fakeYouTube(channels: Record<string, Stats>) {
	const requestedIds: string[][] = [];
	const fetch: typeof globalThis.fetch = async (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input);
		if (url.href.includes(API_KEY)) {
			throw new Error("the API key leaked into the request URL");
		}
		if (new Headers(init?.headers).get("X-Goog-Api-Key") !== API_KEY) {
			return Response.json(
				{
					error: {
						message: "API key not valid.",
						errors: [{ reason: "badRequest" }],
					},
				},
				{ status: 400 },
			);
		}
		const ids = url.searchParams.get("id")?.split(",") ?? [];
		requestedIds.push(ids);
		return Response.json({
			kind: "youtube#channelListResponse",
			items: ids.flatMap((id) => {
				const stats = channels[id];
				return stats ? [channelItem(id, stats)] : [];
			}),
		});
	};
	return { fetch, requestedIds };
}

const dayOneStats: Record<string, Stats> = {
	[ALPHA]: { title: "Alpha", subscribers: 1000, views: 50000, videoCount: 10 },
	[BETA]: { title: "Beta", subscribers: null, views: 7, videoCount: 1 },
};

const dayTwoStats: Record<string, Stats> = {
	[ALPHA]: { title: "Alpha", subscribers: 1100, views: 52000, videoCount: 11 },
	[BETA]: { title: "Beta", subscribers: null, views: 9, videoCount: 1 },
};

function run(
	catalog: readonly CatalogChannel[],
	fetch: typeof globalThis.fetch,
	now: Date,
) {
	return ingest({ db: env.DB, apiKey: API_KEY, fetch, catalog, now });
}

async function query(sql: string) {
	return (await env.DB.prepare(sql).all()).results;
}

const allChannels = () => query("SELECT * FROM channels ORDER BY youtube_id");
const allSnapshots = () =>
	query("SELECT * FROM snapshots ORDER BY youtube_id, date");

beforeEach(async () => {
	await reset();
	await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
	vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("ingest", () => {
	it("stores each catalog channel and its snapshot for the day", async () => {
		await run(CATALOG, fakeYouTube(dayOneStats).fetch, DAY_ONE);

		expect(await allChannels()).toEqual([
			{
				youtube_id: ALPHA,
				category: "news",
				title: "Alpha",
				handle: "@alpha",
				thumbnail_url: `https://yt3.ggpht.com/${ALPHA}=s240`,
				updated_at: "2026-12-14T03:00:00.000Z",
			},
			{
				youtube_id: BETA,
				category: "music",
				title: "Beta",
				handle: "@beta",
				thumbnail_url: `https://yt3.ggpht.com/${BETA}=s240`,
				updated_at: "2026-12-14T03:00:00.000Z",
			},
		]);
		expect(await allSnapshots()).toEqual([
			{
				youtube_id: ALPHA,
				date: "2026-12-14",
				subscribers: 1000,
				views: 50000,
				video_count: 10,
			},
			{
				youtube_id: BETA,
				date: "2026-12-14",
				subscribers: null,
				views: 7,
				video_count: 1,
			},
		]);
	});

	it("leaves the same rows when it runs twice on one day", async () => {
		const youtube = fakeYouTube(dayOneStats);
		await run(CATALOG, youtube.fetch, DAY_ONE);
		const channels = await allChannels();
		const snapshots = await allSnapshots();

		await run(CATALOG, youtube.fetch, DAY_ONE);

		expect(await allChannels()).toEqual(channels);
		expect(await allSnapshots()).toEqual(snapshots);
		expect(snapshots).toHaveLength(2);
	});

	it("replaces the day's snapshot when it runs again later that day", async () => {
		await run(CATALOG, fakeYouTube(dayOneStats).fetch, DAY_ONE);
		await run(CATALOG, fakeYouTube(dayTwoStats).fetch, DAY_ONE_EVENING);

		expect(
			await query("SELECT youtube_id, date, views FROM snapshots ORDER BY 1"),
		).toEqual([
			{ youtube_id: ALPHA, date: "2026-12-14", views: 52000 },
			{ youtube_id: BETA, date: "2026-12-14", views: 9 },
		]);
	});

	it("adds a snapshot on the next day and keeps the earlier one", async () => {
		await run(CATALOG, fakeYouTube(dayOneStats).fetch, DAY_ONE);
		await run(CATALOG, fakeYouTube(dayTwoStats).fetch, DAY_TWO);

		expect(
			await query(
				"SELECT youtube_id, date, views FROM snapshots ORDER BY 1, 2",
			),
		).toEqual([
			{ youtube_id: ALPHA, date: "2026-12-14", views: 50000 },
			{ youtube_id: ALPHA, date: "2026-12-15", views: 52000 },
			{ youtube_id: BETA, date: "2026-12-14", views: 7 },
			{ youtube_id: BETA, date: "2026-12-15", views: 9 },
		]);
		expect(await allChannels()).toHaveLength(2);
	});

	it("deletes a channel that leaves the catalog and keeps its snapshots", async () => {
		await run(CATALOG, fakeYouTube(dayOneStats).fetch, DAY_ONE);
		await run(
			CATALOG.filter((entry) => entry.youtubeId !== BETA),
			fakeYouTube(dayTwoStats).fetch,
			DAY_TWO,
		);

		expect(await query("SELECT youtube_id FROM channels")).toEqual([
			{ youtube_id: ALPHA },
		]);
		expect(
			await query("SELECT youtube_id, date FROM snapshots ORDER BY 1, 2"),
		).toEqual([
			{ youtube_id: ALPHA, date: "2026-12-14" },
			{ youtube_id: ALPHA, date: "2026-12-15" },
			{ youtube_id: BETA, date: "2026-12-14" },
		]);
	});

	it("logs and skips a channel that YouTube does not return", async () => {
		const youtube = fakeYouTube({ [ALPHA]: dayOneStats[ALPHA] as Stats });
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		await run(CATALOG, youtube.fetch, DAY_ONE);

		expect(await query("SELECT youtube_id FROM snapshots")).toEqual([
			{ youtube_id: ALPHA },
		]);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining(BETA));
	});

	it("asks YouTube for at most 50 channels per request", async () => {
		const ids = Array.from({ length: 51 }, (_, n) => channelId(n + 100));
		const youtube = fakeYouTube(
			Object.fromEntries(
				ids.map((id) => [
					id,
					{ title: id, subscribers: 1, views: 1, videoCount: 1 },
				]),
			),
		);

		await run(
			ids.map((youtubeId) => ({ youtubeId, category: "comedy" })),
			youtube.fetch,
			DAY_ONE,
		);

		expect(youtube.requestedIds.map((batch) => batch.length)).toEqual([50, 1]);
		expect(youtube.requestedIds.flat()).toEqual(ids);
		expect(await allSnapshots()).toHaveLength(51);
	});

	it("throws the YouTube status and reason without the key, and writes nothing", async () => {
		const quotaExceeded: typeof globalThis.fetch = async () =>
			Response.json(
				{
					error: {
						code: 403,
						message:
							"The request cannot be completed because you have exceeded your quota.",
						errors: [{ domain: "youtube.quota", reason: "quotaExceeded" }],
					},
				},
				{ status: 403 },
			);

		const error = await run(CATALOG, quotaExceeded, DAY_ONE).catch(
			(caught: unknown) => caught,
		);

		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toMatch(/403 quotaExceeded/);
		expect((error as Error).message).not.toContain(API_KEY);
		expect(await allChannels()).toEqual([]);
		expect(await allSnapshots()).toEqual([]);
	});
});
