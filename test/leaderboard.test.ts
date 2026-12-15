import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { getLeaderboard, type SortKey } from "../src/leaderboard";
import { resetDatabase, type SeedChannel, seed } from "./seed";

const LATEST = "2026-12-15";
const DAY_BEFORE = "2026-12-14";
const WEEK_AGO = "2026-12-08";

const channelId = (n: number) => `UC${String(n).padStart(22, "0")}`;
const ALPHA = channelId(1);
const BETA = channelId(2);
const GAMMA = channelId(3);
const DELTA = channelId(4);
const ECHO = channelId(5);
const FOXTROT = channelId(6);
const GOLF = channelId(7);

const CHANNELS: SeedChannel[] = [
	{
		youtubeId: ALPHA,
		category: "music",
		title: "Alpha",
		snapshots: {
			[LATEST]: { subscribers: 300_000_000, views: 290_000_000_000 },
			[DAY_BEFORE]: { subscribers: 300_000_000, views: 289_900_000_000 },
			[WEEK_AGO]: { subscribers: 299_000_000, views: 289_000_000_000 },
		},
	},
	{
		youtubeId: BETA,
		category: "music",
		title: "Beta",
		snapshots: {
			[LATEST]: { subscribers: 300_000_000, views: 100_000_000_000 },
			[WEEK_AGO]: { subscribers: 300_000_000, views: 97_000_000_000 },
		},
	},
	{
		youtubeId: GAMMA,
		category: "music",
		title: "Gamma",
		snapshots: {
			[LATEST]: { subscribers: null, views: 500_000_000_000 },
			[WEEK_AGO]: { subscribers: null, views: 498_000_000_000 },
		},
	},
	{
		youtubeId: DELTA,
		category: "music",
		title: "Delta",
		snapshots: {
			[LATEST]: { subscribers: 50_000_000, views: 10_000_000_000 },
			"2026-12-09": { subscribers: 49_000_000, views: 9_900_000_000 },
			"2026-12-07": { subscribers: 49_000_000, views: 9_800_000_000 },
		},
	},
	{
		youtubeId: ECHO,
		category: "news",
		title: "Echo",
		snapshots: { [LATEST]: { subscribers: 1_000_000, views: 1_000_000_000 } },
	},
	{
		youtubeId: FOXTROT,
		category: "music",
		title: "Foxtrot",
		snapshots: {
			[DAY_BEFORE]: { subscribers: 900_000_000, views: 900_000_000_000 },
		},
	},
];

async function board(category: "music" | "news", sort: SortKey) {
	return getLeaderboard(env.DB, category, sort);
}

async function titles(sort: SortKey) {
	return (await board("music", sort)).rows.map((row) => [row.rank, row.title]);
}

beforeEach(async () => {
	await resetDatabase();
	await seed(CHANNELS);
});

describe("getLeaderboard", () => {
	it("ranks by subscribers, breaks ties by views, and puts hidden counts last", async () => {
		expect(await board("music", "subscribers")).toEqual({
			asOf: LATEST,
			rows: [
				{
					rank: 1,
					youtubeId: ALPHA,
					title: "Alpha",
					handle: "@alpha",
					thumbnailUrl: `https://yt3.ggpht.com/${ALPHA}=s240`,
					subscribers: 300_000_000,
					views: 290_000_000_000,
					videoCount: 100,
					viewsGained7d: 1_000_000_000,
					subscribersGained7d: 1_000_000,
				},
				expect.objectContaining({ rank: 2, title: "Beta" }),
				expect.objectContaining({ rank: 3, title: "Delta" }),
				expect.objectContaining({ rank: 4, title: "Gamma", subscribers: null }),
			],
		});
	});

	it("ranks by total views", async () => {
		expect(await titles("views")).toEqual([
			[1, "Gamma"],
			[2, "Alpha"],
			[3, "Beta"],
			[4, "Delta"],
		]);
	});

	it("ranks by views gained in 7 days and puts unknown gains last", async () => {
		expect(await titles("growth")).toEqual([
			[1, "Beta"],
			[2, "Gamma"],
			[3, "Alpha"],
			[4, "Delta"],
		]);
	});

	it("computes gains from the snapshot exactly 7 days earlier, or leaves them null", async () => {
		const { rows } = await board("music", "subscribers");

		expect(
			rows.map(({ title, viewsGained7d, subscribersGained7d }) => ({
				title,
				viewsGained7d,
				subscribersGained7d,
			})),
		).toEqual([
			{
				title: "Alpha",
				viewsGained7d: 1_000_000_000,
				subscribersGained7d: 1_000_000,
			},
			{ title: "Beta", viewsGained7d: 3_000_000_000, subscribersGained7d: 0 },
			{ title: "Delta", viewsGained7d: null, subscribersGained7d: null },
			{
				title: "Gamma",
				viewsGained7d: 2_000_000_000,
				subscribersGained7d: null,
			},
		]);
	});

	it("lists only the category's catalog channels that have a snapshot on the latest date", async () => {
		await env.DB.prepare(
			`INSERT INTO snapshots (youtube_id, date, subscribers, views, video_count)
			VALUES (?1, ?2, 1, 1, 1)`,
		)
			.bind(GOLF, LATEST)
			.run();

		expect(await board("news", "subscribers")).toEqual({
			asOf: LATEST,
			rows: [expect.objectContaining({ rank: 1, title: "Echo" })],
		});
		expect((await titles("subscribers")).map(([, title]) => title)).toEqual([
			"Alpha",
			"Beta",
			"Delta",
			"Gamma",
		]);
	});

	it("returns no rows and no date when there are no snapshots", async () => {
		await resetDatabase();

		expect(await board("music", "growth")).toEqual({ asOf: null, rows: [] });
	});
});
