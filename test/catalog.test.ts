import { describe, expect, it } from "vitest";
import { CHANNELS } from "../src/catalog";

const ids = CHANNELS.map((channel) => channel.youtubeId);

describe("CHANNELS", () => {
	it("lists each YouTube channel once", () => {
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
	});

	it("uses YouTube channel IDs", () => {
		expect(ids.filter((id) => !/^UC[\w-]{22}$/.test(id))).toEqual([]);
	});
});
