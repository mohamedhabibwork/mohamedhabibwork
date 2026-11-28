import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { withDb } from "#/db";
import { services } from "#/db/schema";
import { PAYPAL_CURRENCIES, parseCheckoutPrice } from "#/lib/contact";
import { createOrder, PayPalError, paypalEnv } from "#/server/paypal";
import { createPayment } from "#/server/payments";
import { allowRateLimit } from "#/server/rate-limit";

const ORDER_WINDOW_MS = 10 * 60_000;
const ORDER_LIMIT = 10;

const body = z.object({
	service: z
		.string()
		.trim()
		.regex(/^[a-z0-9-]{1,80}$/),
	notes: z.string().trim().max(1000).optional().default(""),
});

const json = (data: unknown, status = 200) =>
	Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Only this site's pages may start a checkout: browsers always send Origin on POST, and it must be ours. */
function sameOrigin(request: Request) {
	const origin = request.headers.get("origin");
	if (!origin) return false;
	try {
		return new URL(origin).host === new URL(request.url).host;
	} catch {
		return false;
	}
}

/**
 * POST /api/paypal/orders { service, notes? } → { id }
 * Creates a PayPal order for a published service with an exact price. The amount is read from the database
 * and stored with the order; capture and webhooks are checked against it.
 */
export const Route = createFileRoute("/api/paypal/orders")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				if (!sameOrigin(request)) return json({ error: "Forbidden" }, 403);
				const ip =
					request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
					request.headers.get("x-real-ip") ||
					undefined;
				if (!allowRateLimit("paypal-order", ip, ORDER_LIMIT, ORDER_WINDOW_MS)) {
					return json(
						{ error: "Too many checkout attempts. Please wait a moment and try again." },
						429,
					);
				}
				const parsed = body.safeParse(await request.json().catch(() => null));
				if (!parsed.success) return json({ error: "Invalid request" }, 400);
				const svc = await withDb((db) =>
					db.query.services.findFirst({
						where: and(eq(services.slug, parsed.data.service), eq(services.published, true)),
					}),
				);
				const price = svc ? parseCheckoutPrice(svc.startingAt) : null;
				if (!svc || !price || !PAYPAL_CURRENCIES.has(price.currency))
					return json({ error: "This service can't be paid online" }, 404);
				try {
					const amount = price.amount.toFixed(2);
					const order = await createOrder({
						slug: svc.slug,
						title: svc.title,
						amount: price.amount,
						currency: price.currency,
					});
					await createPayment(order.id, {
						status: order.status,
						environment: paypalEnv(),
						service: svc.slug,
						amount,
						currency: price.currency,
						notes: parsed.data.notes,
					});
					return json({ id: order.id });
				} catch (error) {
					const status = error instanceof PayPalError ? error.status : 500;
					console.error(
						"PayPal create order failed:",
						error instanceof Error ? error.message : error,
					);
					return json(
						{ error: "Couldn't start PayPal checkout. Please try again." },
						status >= 500 ? 502 : 400,
					);
				}
			},
		},
	},
});
