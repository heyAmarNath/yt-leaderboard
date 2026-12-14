CREATE TABLE channels (
	youtube_id TEXT PRIMARY KEY,
	category TEXT NOT NULL,
	title TEXT NOT NULL,
	handle TEXT,
	thumbnail_url TEXT,
	updated_at TEXT NOT NULL
);

CREATE TABLE snapshots (
	youtube_id TEXT NOT NULL,
	date TEXT NOT NULL, -- YYYY-MM-DD, UTC
	subscribers INTEGER, -- NULL when the channel hides its subscriber count
	views INTEGER NOT NULL,
	video_count INTEGER NOT NULL,
	PRIMARY KEY (youtube_id, date)
);

CREATE INDEX snapshots_by_date ON snapshots (date);
