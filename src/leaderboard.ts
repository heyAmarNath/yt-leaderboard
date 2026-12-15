import * as z from "zod/mini";
import type { CategorySlug } from "./catalog";

export const SORTS = [
	{
		key: "subscribers",
		label: "Subscribers",
		caption: "Ranked by subscribers. Channels that hide their count rank last.",
	},
	{ key: "views", label: "Views", caption: "Ranked by total views." },
	{
		key: "growth",
		label: "Growth",
		caption: "Ranked by views gained in the last 7 days.",
	},
] as const;

export type Sort = (typeof SORTS)[number];
export type SortKey = Sort["key"];

export const DEFAULT_SORT: Sort = SORTS[0];

export function parseSort(value: string | undefined): Sort {
	return SORTS.find((sort) => sort.key === value) ?? DEFAULT_SORT;
}

const ORDER_BY: Record<SortKey, string> = {
	subscribers: "subscribers DESC NULLS LAST, views DESC",
	views: "views DESC",
	growth: "viewsGained7d DESC NULLS LAST, views DESC",
};

const boardQuery = (sort: SortKey) => `
	WITH board AS (
		SELECT
			latest.date AS asOf,
			c.youtube_id AS youtubeId,
			c.title,
			c.handle,
			c.thumbnail_url AS thumbnailUrl,
			latest.subscribers,
			latest.views,
			latest.video_count AS videoCount,
			latest.views - weekAgo.views AS viewsGained7d,
			latest.subscribers - weekAgo.subscribers AS subscribersGained7d
		FROM channels AS c
		JOIN snapshots AS latest
			ON latest.youtube_id = c.youtube_id
			AND latest.date = (SELECT MAX(date) FROM snapshots)
		LEFT JOIN snapshots AS weekAgo
			ON weekAgo.youtube_id = c.youtube_id
			AND weekAgo.date = date(latest.date, '-7 days')
		WHERE c.category = ?1
	)
	SELECT ROW_NUMBER() OVER (ORDER BY ${ORDER_BY[sort]}, youtubeId) AS rank, *
	FROM board
	ORDER BY rank`;

const BoardRow = z.object({
	asOf: z.string(),
	rank: z.number(),
	youtubeId: z.string(),
	title: z.string(),
	handle: z.nullable(z.string()),
	thumbnailUrl: z.nullable(z.string()),
	subscribers: z.nullable(z.number()),
	views: z.number(),
	videoCount: z.number(),
	viewsGained7d: z.nullable(z.number()),
	subscribersGained7d: z.nullable(z.number()),
});

export type LeaderboardRow = Omit<z.infer<typeof BoardRow>, "asOf">;

export type Leaderboard = {
	asOf: string | null;
	rows: LeaderboardRow[];
};

export async function getLeaderboard(
	db: D1Database,
	category: CategorySlug,
	sort: SortKey,
): Promise<Leaderboard> {
	const { results } = await db.prepare(boardQuery(sort)).bind(category).all();
	const rows = z.array(BoardRow).parse(results);
	return {
		asOf: rows[0]?.asOf ?? null,
		rows: rows.map(({ asOf: _, ...row }) => row),
	};
}
