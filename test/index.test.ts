import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "../src/app-name";

describe("GET /", () => {
	it("renders the coming-soon page", async () => {
		const res = await exports.default.fetch("https://example.com/");

		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toMatch(/^text\/html/);
		const body = await res.text();
		expect(body).toMatch(/^<!DOCTYPE html>/i);
		expect(body).toContain(`<title>${APP_NAME}</title>`);
		expect(body).toContain(`<h1>${APP_NAME}</h1>`);
	});
});

describe("GET /health", () => {
	it("reports ok", async () => {
		const res = await exports.default.fetch("https://example.com/health");

		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toMatch(/^application\/json/);
		expect(await res.json()).toEqual({ ok: true });
	});
});
