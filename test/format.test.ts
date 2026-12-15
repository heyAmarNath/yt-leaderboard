import { describe, expect, it } from "vitest";
import { formatCount, formatDate, formatGain } from "../src/format";

describe("formatCount", () => {
	it.each([
		[0, "0", "0"],
		[950, "950", "950"],
		[1_234, "1.23K", "1,234"],
		[1_200_000, "1.2M", "1,200,000"],
		[16_249_999, "16.2M", "16,249,999"],
		[317_000_000, "317M", "317,000,000"],
		[289_512_345_678, "290B", "289,512,345,678"],
	])("shows %d as %s, with the exact value %s", (value, short, full) => {
		expect(formatCount(value)).toEqual({ compact: short, exact: full });
	});
});

describe("formatGain", () => {
	it.each([
		[48_300_000, "+48.3M", "+48,300,000"],
		[0, "0", "0"],
		[-2_100, "-2.1K", "-2,100"],
	])("shows %d as %s, with the exact value %s", (value, short, full) => {
		expect(formatGain(value)).toEqual({ compact: short, exact: full });
	});
});

describe("formatDate", () => {
	it("shows a UTC date without shifting it to another day", () => {
		expect(formatDate("2026-12-15")).toBe("Dec 15, 2026");
		expect(formatDate("2027-01-01")).toBe("Jan 1, 2027");
	});
});
