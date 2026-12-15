-- Local development only: run it with `npm run backfill-local`.
-- Copies each channel's latest snapshot into the 9 days before it, with
-- invented daily growth, so the 7-day columns have data. Existing rows win.
WITH RECURSIVE
	days (n) AS (
		SELECT 1
		UNION ALL
		SELECT n + 1 FROM days WHERE n < 9
	),
	latest AS (
		SELECT
			youtube_id,
			date,
			subscribers,
			views,
			video_count,
			(unicode(substr(youtube_id, 3)) * 7 + unicode(substr(youtube_id, 4)) * 3 + unicode(substr(youtube_id, 5))) % 40 + 5 AS rate
		FROM snapshots
		WHERE date = (SELECT MAX(date) FROM snapshots)
	)
INSERT OR IGNORE INTO snapshots (youtube_id, date, subscribers, views, video_count)
SELECT
	youtube_id,
	date(date, '-' || n || ' days'),
	subscribers - subscribers * rate * n / 300000,
	views - views * rate * n / 100000,
	max(video_count - n, 0)
FROM latest, days;
