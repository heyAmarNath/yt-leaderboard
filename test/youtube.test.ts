import { describe, expect, it } from "vitest";
import { parseChannelsList } from "../src/youtube";

const response = {
	kind: "youtube#channelListResponse",
	etag: "UPbXsIo7bwWA1novLj9hQBC6tCU",
	pageInfo: { totalResults: 2, resultsPerPage: 50 },
	items: [
		{
			kind: "youtube#channel",
			etag: "dcIIJ9AdbqZJ57pCMU-0OwYYCvE",
			id: "UCZFMm1mMw0F81Z37aaEzTUA",
			snippet: {
				title: "NDTV",
				description: "News from India.",
				customUrl: "@ndtv",
				publishedAt: "2006-05-08T04:31:19Z",
				thumbnails: {
					default: { url: "https://yt3.ggpht.com/ndtv=s88", width: 88 },
					medium: { url: "https://yt3.ggpht.com/ndtv=s240", width: 240 },
					high: { url: "https://yt3.ggpht.com/ndtv=s800", width: 800 },
				},
			},
			statistics: {
				viewCount: "13456789012",
				subscriberCount: "16200000",
				hiddenSubscriberCount: false,
				videoCount: "315057",
			},
		},
		{
			kind: "youtube#channel",
			etag: "Xn7c0v3r2b1a0z9y8x7w6v5u4t3",
			id: "UC0000000000000000000001",
			snippet: {
				title: "Quiet Channel",
				description: "",
				publishedAt: "2015-01-01T00:00:00Z",
				thumbnails: {
					default: { url: "https://yt3.ggpht.com/quiet=s88", width: 88 },
				},
			},
			statistics: {
				viewCount: "0",
				hiddenSubscriberCount: true,
				videoCount: "0",
			},
		},
	],
};

describe("parseChannelsList", () => {
	it("maps each channel to numbers, a handle, and a thumbnail", () => {
		expect(parseChannelsList(response)).toEqual([
			{
				youtubeId: "UCZFMm1mMw0F81Z37aaEzTUA",
				title: "NDTV",
				handle: "@ndtv",
				thumbnailUrl: "https://yt3.ggpht.com/ndtv=s240",
				subscribers: 16200000,
				views: 13456789012,
				videoCount: 315057,
			},
			{
				youtubeId: "UC0000000000000000000001",
				title: "Quiet Channel",
				handle: null,
				thumbnailUrl: "https://yt3.ggpht.com/quiet=s88",
				subscribers: null,
				views: 0,
				videoCount: 0,
			},
		]);
	});

	it("returns no channels when YouTube omits items", () => {
		const empty = {
			kind: "youtube#channelListResponse",
			pageInfo: { totalResults: 0, resultsPerPage: 50 },
		};

		expect(parseChannelsList(empty)).toEqual([]);
	});

	it("rejects a count that is not a whole number", () => {
		const [ndtv] = response.items;
		const broken = {
			items: [
				{ ...ndtv, statistics: { ...ndtv?.statistics, viewCount: "1.5e3" } },
			],
		};

		expect(() => parseChannelsList(broken)).toThrow();
	});
});
