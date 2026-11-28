import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { allowRateLimit, resetRateLimitsForTest } from "./rate-limit";

describe("allowRateLimit", () => {
	beforeEach(() => resetRateLimitsForTest());

	test("allows requests up to the window limit and blocks the next", () => {
		assert.equal(allowRateLimit("login", "1.2.3.4", 2, 60_000, 1_000), true);
		assert.equal(allowRateLimit("login", "1.2.3.4", 2, 60_000, 2_000), true);
		assert.equal(allowRateLimit("login", "1.2.3.4", 2, 60_000, 3_000), false);
	});

	test("resets once the window elapses and isolates distinct subjects", () => {
		assert.equal(allowRateLimit("contact", "1.2.3.4", 1, 10_000, 1_000), true);
		assert.equal(allowRateLimit("contact", "1.2.3.4", 1, 10_000, 5_000), false);
		assert.equal(allowRateLimit("contact", "5.6.7.8", 1, 10_000, 5_000), true);
		assert.equal(allowRateLimit("contact", "1.2.3.4", 1, 10_000, 11_000), true);
	});
});
