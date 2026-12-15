import { Hono } from "hono";
import { CATEGORIES, CHANNELS } from "./catalog";
import { ingest } from "./ingest";
import { getLeaderboard, parseSort } from "./leaderboard";
import { BoardPage, HomePage, NotFoundPage } from "./views";

const PAGE_HEADERS = {
	"Cache-Control": "public, max-age=300, s-maxage=3600",
};

const app = new Hono<{ Bindings: Env }>();

app.get("/", async (c) => {
	const boards = await Promise.all(
		CATEGORIES.map(async (category) => ({
			category,
			board: await getLeaderboard(c.env.DB, category.slug, "subscribers"),
		})),
	);
	return c.html(<HomePage boards={boards} />, 200, PAGE_HEADERS);
});

app.get("/c/:category", async (c) => {
	const category = CATEGORIES.find(
		({ slug }) => slug === c.req.param("category"),
	);
	if (!category) {
		return c.notFound();
	}
	const sort = parseSort(c.req.query("sort"));
	const board = await getLeaderboard(c.env.DB, category.slug, sort.key);
	return c.html(
		<BoardPage category={category} sort={sort} board={board} />,
		200,
		PAGE_HEADERS,
	);
});

app.get("/health", (c) => c.json({ ok: true }));

app.notFound((c) => c.html(<NotFoundPage />, 404));

export default {
	fetch: app.fetch,
	scheduled(controller, env, ctx) {
		ctx.waitUntil(
			ingest({
				db: env.DB,
				apiKey: env.YOUTUBE_API_KEY,
				fetch,
				catalog: CHANNELS,
				now: new Date(controller.scheduledTime),
			}),
		);
	},
} satisfies ExportedHandler<Env>;
