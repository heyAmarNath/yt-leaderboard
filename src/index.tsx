import { Hono } from "hono";
import { jsxRenderer } from "hono/jsx-renderer";
import { APP_NAME } from "./app-name";

const app = new Hono<{ Bindings: Env }>();

app.use(
	"/",
	jsxRenderer(
		({ children }) => (
			<html lang="en">
				<head>
					<meta charset="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<title>{APP_NAME}</title>
				</head>
				<body>{children}</body>
			</html>
		),
		{ docType: true },
	),
);

app.get("/", (c) =>
	c.render(
		<main>
			<h1>{APP_NAME}</h1>
			<p>YouTube channels ranked by category. Coming soon.</p>
		</main>,
	),
);

app.get("/health", (c) => c.json({ ok: true }));

export default {
	fetch: app.fetch,
	scheduled(controller) {
		console.log(`cron ${controller.cron} fired; ingest lands in Phase 2`);
	},
} satisfies ExportedHandler<Env>;
