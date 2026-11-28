type WindowSlot = { start: number; count: number };

const buckets = new Map<string, WindowSlot>();
const SWEEP_INTERVAL_MS = 5 * 60_000;
const MAX_IDLE_MS = 60 * 60_000;
let lastSweep = 0;

function sweepExpired(now: number) {
	if (now - lastSweep < SWEEP_INTERVAL_MS) return;
	lastSweep = now;
	for (const [key, slot] of buckets) {
		if (now - slot.start > MAX_IDLE_MS) buckets.delete(key);
	}
}

/**
 * Fixed-window rate limiter keyed by `<bucket>:<subject>`.
 * Returns true when the request is within `limit` for `windowMs`, false when throttled.
 */
export function allowRateLimit(
	bucket: string,
	subject: string | undefined,
	limit: number,
	windowMs: number,
	now = Date.now(),
): boolean {
	sweepExpired(now);
	const key = `${bucket}:${subject || "unknown"}`;
	const current = buckets.get(key);
	if (!current || now - current.start >= windowMs) {
		buckets.set(key, { start: now, count: 1 });
		return true;
	}
	current.count += 1;
	return current.count <= limit;
}

export function resetRateLimitsForTest() {
	buckets.clear();
	lastSweep = 0;
}
