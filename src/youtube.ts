import * as z from "zod/mini";

export type YouTubeChannel = {
	youtubeId: string;
	title: string;
	handle: string | null;
	thumbnailUrl: string | null;
	subscribers: number | null;
	views: number;
	videoCount: number;
};

const CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels";
const MAX_IDS_PER_REQUEST = 50;

const Count = z.pipe(
	z.string().check(z.regex(/^\d+$/)),
	z.transform((digits: string) => Number(digits)),
);

const Thumbnail = z.object({ url: z.string() });

const counts = { viewCount: Count, videoCount: Count };

const ChannelItem = z.object({
	id: z.string(),
	snippet: z.object({
		title: z.string(),
		customUrl: z.optional(z.string()),
		thumbnails: z.object({
			default: z.optional(Thumbnail),
			medium: z.optional(Thumbnail),
		}),
	}),
	statistics: z.discriminatedUnion("hiddenSubscriberCount", [
		z.object({ ...counts, hiddenSubscriberCount: z.literal(true) }),
		z.object({
			...counts,
			hiddenSubscriberCount: z.literal(false),
			subscriberCount: Count,
		}),
	]),
});

const ChannelsListResponse = z.object({
	items: z._default(z.array(ChannelItem), []),
});

const ErrorResponse = z.object({
	error: z.object({
		message: z.string(),
		errors: z._default(z.array(z.object({ reason: z.string() })), []),
	}),
});

function toChannel({
	id,
	snippet,
	statistics,
}: z.infer<typeof ChannelItem>): YouTubeChannel {
	const thumbnail = snippet.thumbnails.medium ?? snippet.thumbnails.default;
	return {
		youtubeId: id,
		title: snippet.title,
		handle: snippet.customUrl ?? null,
		thumbnailUrl: thumbnail?.url ?? null,
		subscribers: statistics.hiddenSubscriberCount
			? null
			: statistics.subscriberCount,
		views: statistics.viewCount,
		videoCount: statistics.videoCount,
	};
}

export function parseChannelsList(body: unknown): YouTubeChannel[] {
	return ChannelsListResponse.parse(body).items.map(toChannel);
}

async function describeFailure(res: Response): Promise<string> {
	const body = ErrorResponse.safeParse(await res.json().catch(() => null));
	const detail = body.success
		? `${body.data.error.errors[0]?.reason ?? "unknown"}: ${body.data.error.message}`
		: "unknown";
	return `YouTube channels.list returned ${res.status} ${detail}`;
}

async function fetchPage(
	ids: readonly string[],
	apiKey: string,
	fetch: typeof globalThis.fetch,
): Promise<YouTubeChannel[]> {
	const url = new URL(CHANNELS_URL);
	url.search = new URLSearchParams({
		part: "snippet,statistics",
		id: ids.join(","),
		maxResults: String(MAX_IDS_PER_REQUEST),
	}).toString();
	const res = await fetch(url, { headers: { "X-Goog-Api-Key": apiKey } });
	if (!res.ok) {
		throw new Error(await describeFailure(res));
	}
	return parseChannelsList(await res.json());
}

export async function fetchChannels(
	ids: readonly string[],
	apiKey: string,
	fetch: typeof globalThis.fetch,
): Promise<YouTubeChannel[]> {
	const pages: Promise<YouTubeChannel[]>[] = [];
	for (let start = 0; start < ids.length; start += MAX_IDS_PER_REQUEST) {
		const page = ids.slice(start, start + MAX_IDS_PER_REQUEST);
		pages.push(fetchPage(page, apiKey, fetch));
	}
	return (await Promise.all(pages)).flat();
}
