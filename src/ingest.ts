import type { CatalogChannel } from "./catalog";
import { fetchChannels } from "./youtube";

export type IngestOptions = {
	db: D1Database;
	apiKey: string;
	fetch: typeof globalThis.fetch;
	catalog: readonly CatalogChannel[];
	now: Date;
};

const UPSERT_CHANNEL = `
	INSERT INTO channels (youtube_id, category, title, handle, thumbnail_url, updated_at)
	VALUES (?1, ?2, ?3, ?4, ?5, ?6)
	ON CONFLICT (youtube_id) DO UPDATE SET
		category = excluded.category,
		title = excluded.title,
		handle = excluded.handle,
		thumbnail_url = excluded.thumbnail_url,
		updated_at = excluded.updated_at`;

const UPSERT_SNAPSHOT = `
	INSERT INTO snapshots (youtube_id, date, subscribers, views, video_count)
	VALUES (?1, ?2, ?3, ?4, ?5)
	ON CONFLICT (youtube_id, date) DO UPDATE SET
		subscribers = excluded.subscribers,
		views = excluded.views,
		video_count = excluded.video_count`;

const DELETE_UNLISTED_CHANNELS = `
	DELETE FROM channels
	WHERE youtube_id NOT IN (SELECT value FROM json_each(?1))`;

export async function ingest({
	db,
	apiKey,
	fetch,
	catalog,
	now,
}: IngestOptions): Promise<void> {
	const ids = catalog.map((entry) => entry.youtubeId);
	const found = new Map(
		(await fetchChannels(ids, apiKey, fetch)).map((channel) => [
			channel.youtubeId,
			channel,
		]),
	);
	const updatedAt = now.toISOString();
	const date = updatedAt.slice(0, 10);

	const upsertChannel = db.prepare(UPSERT_CHANNEL);
	const upsertSnapshot = db.prepare(UPSERT_SNAPSHOT);
	const writes = catalog.flatMap(({ youtubeId, category }) => {
		const channel = found.get(youtubeId);
		if (!channel) {
			return [];
		}
		return [
			upsertChannel.bind(
				youtubeId,
				category,
				channel.title,
				channel.handle,
				channel.thumbnailUrl,
				updatedAt,
			),
			upsertSnapshot.bind(
				youtubeId,
				date,
				channel.subscribers,
				channel.views,
				channel.videoCount,
			),
		];
	});

	await db.batch([
		...writes,
		db.prepare(DELETE_UNLISTED_CHANNELS).bind(JSON.stringify(ids)),
	]);

	const missing = ids.filter((id) => !found.has(id));
	if (missing.length > 0) {
		console.warn(
			`ingest: YouTube returned no channel for ${missing.join(", ")}`,
		);
	}
	console.log(
		`ingest: saved ${ids.length - missing.length} of ${ids.length} channels for ${date}`,
	);
}
