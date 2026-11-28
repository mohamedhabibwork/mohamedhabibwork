import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
	adminCredentials,
	createSession,
	destroySession,
	isSignedIn,
	verifyPassword,
} from "#/server/auth";
import { clientIp } from "#/server/client-ip";
import { allowRateLimit } from "#/server/rate-limit";
import { verifyTurnstile } from "#/server/turnstile";

const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_LIMIT = 10;

export const getSession = createServerFn({ method: "GET" }).handler(async () => ({
	signedIn: await isSignedIn(),
}));

const signInSchema = z.object({
	email: z.string().trim().pipe(z.email()),
	password: z.string().min(1).max(200),
	turnstile: z.string().max(2048).default(""),
});

export const signIn = createServerFn({ method: "POST" })
	.validator((input: unknown) => signInSchema.parse(input))
	.handler(async ({ data }) => {
		const ip = clientIp();
		if (!allowRateLimit("login", ip, LOGIN_LIMIT, LOGIN_WINDOW_MS)) {
			return {
				ok: false as const,
				error: "Too many sign-in attempts. Please wait a few minutes and try again.",
			};
		}
		if (!(await verifyTurnstile(data.turnstile, "login", ip))) {
			return {
				ok: false as const,
				error: "Please complete the verification and try again.",
			};
		}
		const admin = adminCredentials();
		const ok =
			data.email.toLowerCase() === admin.email &&
			(await verifyPassword(data.password, admin.passwordHash));
		if (!ok) {
			// Same message and similar timing for a wrong email or password.
			await new Promise((r) => setTimeout(r, 400));
			return { ok: false as const, error: "Email or password is incorrect." };
		}
		await createSession();
		return { ok: true as const };
	});

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
	await destroySession();
	return { ok: true as const };
});
