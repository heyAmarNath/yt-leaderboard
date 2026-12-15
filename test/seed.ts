import { applyD1Migrations, reset } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { CategorySlug } from "../src/catalog";

export type SeedChannel = {
	youtubeId: string;
	category: CategorySlug;
	title: string;
	snapshots: Record<string, { subscribers: number | null; views: number }>;
};

export async function resetDatabase() {
	await reset();
	await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
}

export async function seed(channels: readonly SeedChannel[]) {
	const insertChannel = env.DB.prepare(
		`INSERT INTO channels (youtube_id, category, title, handle, thumbnail_url, updated_at)
		VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
	);
	const insertSnapshot = env.DB.prepare(
		`INSERT INTO snapshots (youtube_id, date, subscribers, views, video_count)
		VALUES (?1, ?2, ?3, ?4, ?5)`,
	);
	await env.DB.batch(
		channels.flatMap(({ youtubeId, category, title, snapshots }) => [
			insertChannel.bind(
				youtubeId,
				category,
				title,
				`@${title.toLowerCase()}`,
				`https://yt3.ggpht.com/${youtubeId}=s240`,
				"2026-12-15T03:00:00.000Z",
			),
			...Object.entries(snapshots).map(([date, { subscribers, views }]) =>
				insertSnapshot.bind(youtubeId, date, subscribers, views, 100),
			),
		]),
	);
}
