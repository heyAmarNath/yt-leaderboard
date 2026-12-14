import * as z from "zod/mini";

const ChannelsResponse = z.object({
	items: z.optional(
		z.array(
			z.object({
				id: z.string(),
				snippet: z.object({
					title: z.string(),
					customUrl: z.optional(z.string()),
				}),
				statistics: z.object({
					subscriberCount: z.optional(z.string()),
					videoCount: z.string(),
				}),
			}),
		),
	),
});

const [category, ...handles] = process.argv.slice(2);
const apiKey = process.env.YOUTUBE_API_KEY;
if (!category || handles.length === 0 || !apiKey) {
	console.error(
		"Usage: npm run resolve-handles -- <category> <@handle>...\nReads YOUTUBE_API_KEY from the environment or .dev.vars.",
	);
	process.exit(1);
}

for (const handle of handles) {
	const url = new URL("https://www.googleapis.com/youtube/v3/channels");
	url.search = new URLSearchParams({
		part: "snippet,statistics",
		forHandle: handle,
	}).toString();
	const res = await fetch(url, { headers: { "X-Goog-Api-Key": apiKey } });
	if (!res.ok) {
		console.error(`${handle}: YouTube returned ${res.status}`);
		process.exitCode = 1;
		continue;
	}
	const channel = ChannelsResponse.parse(await res.json()).items?.[0];
	if (!channel) {
		console.error(`${handle}: no channel has this handle`);
		process.exitCode = 1;
		continue;
	}
	const { snippet, statistics } = channel;
	console.error(
		`${handle}: ${snippet.title}, ${statistics.subscriberCount ?? "hidden"} subscribers, ${statistics.videoCount} videos`,
	);
	console.log(
		`\t{ youtubeId: "${channel.id}", category: "${category}" }, // ${snippet.customUrl ?? handle}`,
	);
}
