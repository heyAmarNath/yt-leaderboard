import { raw } from "hono/html";
import type { PropsWithChildren } from "hono/jsx";
import { APP_NAME } from "./app-name";
import { CATEGORIES, type Category, type CategorySlug } from "./catalog";
import {
	type FormattedCount,
	formatCount,
	formatDate,
	formatGain,
} from "./format";
import {
	DEFAULT_SORT,
	type Leaderboard,
	type LeaderboardRow,
	SORTS,
	type Sort,
	type SortKey,
} from "./leaderboard";

const DESCRIPTION =
	"The biggest YouTube channels in each category, ranked by subscribers, views, and 7-day growth.";

const STYLE = `
:root {
	color-scheme: light dark;
	--bg: #ffffff;
	--fg: #18181b;
	--muted: #52525b;
	--line: #e4e4e7;
	--surface: #f4f4f5;
	--accent: #a21caf;
}
@media (prefers-color-scheme: dark) {
	:root {
		--bg: #09090b;
		--fg: #f4f4f5;
		--muted: #a1a1aa;
		--line: #27272a;
		--surface: #18181b;
		--accent: #f0abfc;
	}
}
*, ::before, ::after { box-sizing: border-box; }
body {
	margin: 0;
	background: var(--bg);
	color: var(--fg);
	font: 1rem/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
header, main, footer { max-width: 60rem; margin-inline: auto; padding-inline: 1rem; }
header {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.25rem 1.5rem;
	padding-block: 0.75rem;
	border-bottom: 1px solid var(--line);
}
a { color: var(--accent); text-underline-offset: 0.2em; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
.brand { color: var(--fg); font-weight: 700; text-decoration: none; }
nav ul { display: flex; flex-wrap: wrap; list-style: none; margin: 0; padding: 0; }
.categories ul { gap: 0 1rem; }
.categories a { display: block; padding-block: 0.375rem; color: var(--muted); text-decoration: none; }
.categories a:hover { color: var(--fg); }
.categories a[aria-current="page"] {
	color: var(--fg);
	font-weight: 600;
	text-decoration: underline 2px;
	text-underline-offset: 0.4em;
}
h1 { font-size: 1.75rem; line-height: 1.2; margin: 1.5rem 0 0.25rem; }
h2 { font-size: 1.125rem; margin: 0 0 0.75rem; }
.lede { color: var(--muted); margin: 0 0 0.25rem; }
.meta, .note, caption { color: var(--muted); font-size: 0.875rem; }
.meta { margin: 0 0 1.25rem; }
.note { margin: 0 0 1rem; }
.tabs { margin-bottom: 1rem; }
.tabs ul { display: inline-flex; gap: 0.25rem; padding: 0.25rem; border: 1px solid var(--line); border-radius: 999px; }
.tabs a { display: block; padding: 0.25rem 0.875rem; border-radius: 999px; color: var(--fg); text-decoration: none; font-size: 0.875rem; }
.tabs a:hover { background: var(--surface); }
.tabs a[aria-current="page"] { background: var(--fg); color: var(--bg); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
caption { text-align: left; padding-bottom: 0.5rem; }
th, td { padding: 0.625rem 0.5rem; border-bottom: 1px solid var(--line); text-align: left; }
th { font-size: 0.75rem; font-weight: 600; color: var(--muted); }
th[aria-sort] { color: var(--fg); }
.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
th.num { white-space: normal; }
.rank { width: 1%; color: var(--muted); font-variant-numeric: tabular-nums; }
.channel { display: flex; align-items: center; gap: 0.75rem; color: var(--fg); text-decoration: none; }
.channel:hover .title { text-decoration: underline; }
.title { font-weight: 500; overflow-wrap: break-word; }
.handle { display: block; color: var(--muted); font-size: 0.8125rem; }
.avatar { width: 2rem; height: 2rem; flex: none; border-radius: 50%; background: var(--surface); object-fit: cover; }
.cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); }
.card { display: flex; flex-direction: column; padding: 1rem; border: 1px solid var(--line); border-radius: 0.75rem; }
.podium { flex: 1; list-style: none; margin: 0 0 0.75rem; padding: 0; }
.podium li { display: flex; align-items: center; gap: 0.75rem; padding-block: 0.375rem; }
.podium .title { flex: 1; }
.empty { padding: 1.5rem; border: 1px dashed var(--line); border-radius: 0.75rem; text-align: center; }
.empty p { margin: 0; color: var(--muted); }
footer { padding-block: 2rem; color: var(--muted); font-size: 0.8125rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 30rem) {
	table { font-size: 0.875rem; }
	th, td { padding-inline: 0.25rem; }
	.channel { gap: 0.5rem; }
	.avatar { width: 1.75rem; height: 1.75rem; }
	.handle { display: none; }
}
`;

function Layout({
	title,
	current,
	children,
}: PropsWithChildren<{ title: string; current?: CategorySlug }>) {
	return (
		<>
			{raw("<!DOCTYPE html>")}
			<html lang="en">
				<head>
					<meta charset="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<meta name="description" content={DESCRIPTION} />
					<title>{title}</title>
					<style dangerouslySetInnerHTML={{ __html: STYLE }} />
				</head>
				<body>
					<header>
						<a class="brand" href="/">
							{APP_NAME}
						</a>
						<nav class="categories" aria-label="Categories">
							<ul>
								{CATEGORIES.map(({ slug, name }) => (
									<li>
										<a
											href={`/c/${slug}`}
											aria-current={slug === current ? "page" : undefined}
										>
											{name}
										</a>
									</li>
								))}
							</ul>
						</nav>
					</header>
					<main>{children}</main>
					<footer>
						Stats come from the YouTube Data API once a day. YouTube rounds
						subscriber counts to three significant figures, so growth ranks by
						views gained.
					</footer>
				</body>
			</html>
		</>
	);
}

function Count({ value }: { value: FormattedCount }) {
	return <span title={value.exact}>{value.compact}</span>;
}

function Subscribers({ value }: { value: number | null }) {
	return value === null ? (
		<span title="This channel hides its subscriber count">Hidden</span>
	) : (
		<Count value={formatCount(value)} />
	);
}

function Avatar({ url }: { url: string | null }) {
	return url === null ? (
		<span class="avatar" />
	) : (
		<img
			class="avatar"
			src={url}
			alt=""
			width="32"
			height="32"
			loading="lazy"
			decoding="async"
			referrerpolicy="no-referrer"
		/>
	);
}

function Updated({ asOf }: { asOf: string }) {
	return (
		<p class="meta">
			Updated <time datetime={asOf}>{formatDate(asOf)}</time> UTC
		</p>
	);
}

function NoStats() {
	return (
		<div class="empty">
			<h2>No stats yet</h2>
			<p>
				Stats arrive with the first daily update at 03:00 UTC. Check back after
				that.
			</p>
		</div>
	);
}

function CategoryCard({
	category,
	rows,
}: {
	category: Category;
	rows: LeaderboardRow[];
}) {
	return (
		<section class="card" aria-labelledby={`card-${category.slug}`}>
			<h2 id={`card-${category.slug}`}>{category.name}</h2>
			<ol class="podium">
				{rows.slice(0, 3).map((row) => (
					<li>
						<span class="rank">{row.rank}</span>
						<Avatar url={row.thumbnailUrl} />
						<span class="title">{row.title}</span>
						<span class="num">
							<Subscribers value={row.subscribers} />
						</span>
					</li>
				))}
			</ol>
			<a href={`/c/${category.slug}`}>
				See all {rows.length} <span class="sr-only">{category.name}</span>{" "}
				channels
			</a>
		</section>
	);
}

export function HomePage({
	boards,
}: {
	boards: { category: Category; board: Leaderboard }[];
}) {
	const asOf =
		boards.find(({ board }) => board.asOf !== null)?.board.asOf ?? null;
	return (
		<Layout title={APP_NAME}>
			<h1>{APP_NAME}</h1>
			<p class="lede">{DESCRIPTION}</p>
			{asOf === null ? (
				<NoStats />
			) : (
				<>
					<Updated asOf={asOf} />
					<div class="cards">
						{boards.map(({ category, board }) => (
							<CategoryCard category={category} rows={board.rows} />
						))}
					</div>
				</>
			)}
		</Layout>
	);
}

function sortHref(category: Category, sort: Sort) {
	const path = `/c/${category.slug}`;
	return sort.key === DEFAULT_SORT.key ? path : `${path}?sort=${sort.key}`;
}

function BoardTable({ sort, rows }: { sort: Sort; rows: LeaderboardRow[] }) {
	const ariaSort = (key: SortKey) =>
		key === sort.key ? "descending" : undefined;
	return (
		<div class="table-wrap">
			<table>
				<caption>{sort.caption}</caption>
				<thead>
					<tr>
						<th scope="col" class="rank">
							<span aria-hidden="true">#</span>
							<span class="sr-only">Rank</span>
						</th>
						<th scope="col">Channel</th>
						<th scope="col" class="num" aria-sort={ariaSort("subscribers")}>
							Subscribers
						</th>
						<th scope="col" class="num" aria-sort={ariaSort("views")}>
							Views
						</th>
						<th scope="col" class="num" aria-sort={ariaSort("growth")}>
							7-day views
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr>
							<td class="rank">{row.rank}</td>
							<td>
								<a
									class="channel"
									href={`https://www.youtube.com/channel/${row.youtubeId}`}
									target="_blank"
									rel="noopener"
								>
									<Avatar url={row.thumbnailUrl} />
									<span>
										<span class="title">{row.title}</span>
										{row.handle !== null && (
											<span class="handle">{row.handle}</span>
										)}
									</span>
								</a>
							</td>
							<td class="num">
								<Subscribers value={row.subscribers} />
							</td>
							<td class="num">
								<Count value={formatCount(row.views)} />
							</td>
							<td class="num">
								{row.viewsGained7d === null ? (
									<span title="Needs a snapshot from 7 days earlier">
										<span aria-hidden="true">—</span>
										<span class="sr-only">Not available yet</span>
									</span>
								) : (
									<Count value={formatGain(row.viewsGained7d)} />
								)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

export function BoardPage({
	category,
	sort,
	board: { asOf, rows },
}: {
	category: Category;
	sort: Sort;
	board: Leaderboard;
}) {
	return (
		<Layout title={`${category.name} · ${APP_NAME}`} current={category.slug}>
			<h1>{category.name} channels</h1>
			{asOf === null ? (
				<NoStats />
			) : (
				<>
					<Updated asOf={asOf} />
					<nav class="tabs" aria-label="Sort by">
						<ul>
							{SORTS.map((option) => (
								<li>
									<a
										href={sortHref(category, option)}
										aria-current={option.key === sort.key ? "page" : undefined}
									>
										{option.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
					{rows.every((row) => row.viewsGained7d === null) && (
						<p class="note">
							7-day growth is available after 7 days of data. Until then, Growth
							ranks by total views.
						</p>
					)}
					<BoardTable sort={sort} rows={rows} />
				</>
			)}
		</Layout>
	);
}

export function NotFoundPage() {
	return (
		<Layout title={`Page not found · ${APP_NAME}`}>
			<h1>Page not found</h1>
			<p>
				There is no page at this address. Pick a category above, or go to the{" "}
				<a href="/">home page</a>.
			</p>
		</Layout>
	);
}
