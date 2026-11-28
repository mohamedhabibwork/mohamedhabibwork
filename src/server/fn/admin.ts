import { createServerFn } from "@tanstack/react-start";
import { asc, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { withDb } from "#/db";
import {
	atsReports,
	blogPosts,
	cvs,
	experiences,
	messages,
	payments,
	profile,
	projects,
	pushTokens,
	services,
	skills,
} from "#/db/schema";
import { requireOwner } from "#/server/auth";

const list = z.array(z.string().trim().max(400)).max(30);
/** Optional Arabic twin of a text field. Empty or missing falls back to English on the site. */
const arText = (max: number) => z.string().trim().max(max).nullish();
const arList = list.nullish();
const id = z.object({ id: z.number().int().positive() });

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb(async (db) => {
		const [[proj], [exp], [msg], [unread], [cvCount], recentMessages, recentCvs, recentAts] =
			await Promise.all([
				db.select({ n: count() }).from(projects),
				db.select({ n: count() }).from(experiences),
				db.select({ n: count() }).from(messages),
				db.select({ n: count() }).from(messages).where(eq(messages.read, false)),
				db.select({ n: count() }).from(cvs),
				db.select().from(messages).orderBy(desc(messages.createdAt)).limit(5),
				db
					.select({
						id: cvs.id,
						title: cvs.title,
						slug: cvs.slug,
						isPublic: cvs.isPublic,
						updatedAt: cvs.updatedAt,
					})
					.from(cvs)
					.orderBy(desc(cvs.updatedAt))
					.limit(5),
				db
					.select({
						id: atsReports.id,
						cvId: atsReports.cvId,
						jobTitle: atsReports.jobTitle,
						score: atsReports.score,
						createdAt: atsReports.createdAt,
					})
					.from(atsReports)
					.orderBy(desc(atsReports.createdAt))
					.limit(5),
			]);
		return {
			counts: {
				projects: proj.n,
				experiences: exp.n,
				messages: msg.n,
				unread: unread.n,
				cvs: cvCount.n,
			},
			recentMessages,
			recentCvs,
			recentAts,
		};
	});
});

/* ── Profile ── */
const profileSchema = z.object({
	name: z.string().trim().min(1).max(120),
	headline: z.string().trim().min(1).max(160),
	tagline: z.string().trim().max(300),
	summary: z.string().trim().max(3000),
	email: z.string().trim().pipe(z.email()),
	phone: z.string().trim().max(40),
	location: z.string().trim().max(160),
	website: z.string().trim().max(300),
	github: z.string().trim().max(300),
	linkedin: z.string().trim().max(300),
	availability: z.string().trim().max(200),
	headlineAr: arText(160),
	taglineAr: arText(300),
	summaryAr: arText(3000),
	availabilityAr: arText(200),
	education: z
		.array(
			z.object({
				degree: z.string().trim().max(160),
				school: z.string().trim().max(160),
				start: z.string().trim().max(20).default(""),
				end: z.string().trim().max(20).default(""),
			}),
		)
		.max(10)
		.default([]),
	certifications: list.default([]),
	photoUrl: z.string().trim().max(500),
	stats: z
		.array(
			z.object({
				label: z.string().trim().max(60),
				value: z.string().trim().max(20),
			}),
		)
		.max(8),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const getProfile = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb(async (db) => (await db.query.profile.findFirst()) ?? null);
});

export const saveProfile = createServerFn({ method: "POST" })
	.validator((i: unknown) => profileSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) =>
			db
				.insert(profile)
				.values({ id: 1, ...data })
				.onConflictDoUpdate({ target: profile.id, set: data }),
		);
		return { ok: true as const };
	});

/* ── Experience ── */
export const experienceSchema = z.object({
	id: z.number().int().positive().optional(),
	company: z.string().trim().min(1).max(160),
	role: z.string().trim().min(1).max(160),
	location: z.string().trim().max(160),
	start: z.string().trim().min(1).max(20),
	end: z.string().trim().max(20),
	current: z.boolean(),
	summary: z.string().trim().max(1500),
	highlights: list,
	tech: list,
	roleAr: arText(160),
	summaryAr: arText(1500),
	highlightsAr: arList,
	sort: z.number().int(),
});
export type ExperienceInput = z.infer<typeof experienceSchema>;

export const listExperiences = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(experiences).orderBy(asc(experiences.sort)));
});
export const saveExperience = createServerFn({ method: "POST" })
	.validator((i: unknown) => experienceSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		const { id: rowId, ...values } = data;
		return withDb(async (db) => {
			if (rowId) await db.update(experiences).set(values).where(eq(experiences.id, rowId));
			else await db.insert(experiences).values(values);
			return { ok: true as const };
		});
	});
export const deleteExperience = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(experiences).where(eq(experiences.id, data.id)));
		return { ok: true as const };
	});

/* ── Projects ── */
export const projectSchema = z.object({
	id: z.number().int().positive().optional(),
	slug: z
		.string()
		.trim()
		.min(2)
		.max(80)
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes"),
	title: z.string().trim().min(1).max(160),
	subtitle: z.string().trim().max(200),
	category: z.string().trim().max(80),
	year: z.string().trim().max(20),
	summary: z.string().trim().max(1500),
	description: z.string().trim().max(10000).default(""),
	role: z.string().trim().max(300).default(""),
	challenge: z.string().trim().max(1500).default(""),
	outcomes: list.default([]),
	features: list,
	tech: list,
	titleAr: arText(160),
	subtitleAr: arText(200),
	summaryAr: arText(1500),
	descriptionAr: arText(10000),
	roleAr: arText(300),
	challengeAr: arText(1500),
	outcomesAr: arList,
	featuresAr: arList,
	url: z.string().trim().max(300),
	imageUrl: z.string().trim().max(500),
	featured: z.boolean(),
	published: z.boolean(),
	sort: z.number().int(),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const listProjects = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(projects).orderBy(asc(projects.sort)));
});
export const saveProject = createServerFn({ method: "POST" })
	.validator((i: unknown) => projectSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		const { id: rowId, ...values } = data;
		return withDb(async (db) => {
			const clash = await db.query.projects.findFirst({
				where: eq(projects.slug, values.slug),
			});
			if (clash && clash.id !== rowId)
				return {
					ok: false as const,
					error: "Another project already uses that slug.",
				};
			if (rowId) await db.update(projects).set(values).where(eq(projects.id, rowId));
			else await db.insert(projects).values(values);
			return { ok: true as const };
		});
	});
export const deleteProject = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(projects).where(eq(projects.id, data.id)));
		return { ok: true as const };
	});

/* ── Services ── */
export const serviceSchema = z.object({
	id: z.number().int().positive().optional(),
	slug: z
		.string()
		.trim()
		.min(2)
		.max(80)
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes"),
	title: z.string().trim().min(1).max(160),
	icon: z.string().trim().max(40).default("code"),
	summary: z.string().trim().max(500),
	description: z.string().trim().max(10000).default(""),
	deliverables: list.default([]),
	tech: list.default([]),
	startingAt: z.string().trim().max(80).default(""),
	titleAr: arText(160),
	summaryAr: arText(500),
	descriptionAr: arText(10000),
	deliverablesAr: arList,
	published: z.boolean(),
	sort: z.number().int(),
});
export type ServiceInput = z.infer<typeof serviceSchema>;

export const listServices = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(services).orderBy(asc(services.sort)));
});
export const saveService = createServerFn({ method: "POST" })
	.validator((i: unknown) => serviceSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		const { id: rowId, ...values } = data;
		return withDb(async (db) => {
			const clash = await db.query.services.findFirst({
				where: eq(services.slug, values.slug),
			});
			if (clash && clash.id !== rowId)
				return {
					ok: false as const,
					error: "Another service already uses that slug.",
				};
			if (rowId) await db.update(services).set(values).where(eq(services.id, rowId));
			else await db.insert(services).values(values);
			return { ok: true as const };
		});
	});
export const deleteService = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(services).where(eq(services.id, data.id)));
		return { ok: true as const };
	});

/* ── Skills ── */
export const skillSchema = z.object({
	id: z.number().int().positive().optional(),
	name: z.string().trim().min(1).max(80),
	category: z.string().trim().min(1).max(80),
	level: z.number().int().min(1).max(5),
	years: z.number().int().min(0).max(60).nullable(),
	sort: z.number().int(),
});
export type SkillInput = z.infer<typeof skillSchema>;

export const listSkills = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(skills).orderBy(asc(skills.category), asc(skills.sort)));
});
export const saveSkill = createServerFn({ method: "POST" })
	.validator((i: unknown) => skillSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		const { id: rowId, ...values } = data;
		await withDb((db) =>
			rowId
				? db.update(skills).set(values).where(eq(skills.id, rowId))
				: db.insert(skills).values(values),
		);
		return { ok: true as const };
	});
export const deleteSkill = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(skills).where(eq(skills.id, data.id)));
		return { ok: true as const };
	});

/* ── Blog ── */
export const blogPostSchema = z.object({
	id: z.number().int().positive().optional(),
	slug: z
		.string()
		.trim()
		.min(2)
		.max(120)
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes"),
	title: z.string().trim().min(1).max(200),
	excerpt: z.string().trim().max(500).default(""),
	body: z.string().trim().max(50000).default(""),
	tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
	coverUrl: z.string().trim().max(500).default(""),
	published: z.boolean().default(false),
	translationOf: z.number().int().positive().nullable().default(null),
});
export type BlogPostInput = z.infer<typeof blogPostSchema>;

export const listBlogPostsAdmin = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) =>
		db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt)),
	);
});

export const saveBlogPost = createServerFn({ method: "POST" })
	.validator((i: unknown) => blogPostSchema.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		const { id: rowId, ...values } = data;
		if (rowId && values.translationOf === rowId) {
			return {
				ok: false as const,
				error: "A post cannot be a translation of itself.",
			};
		}
		return withDb(async (db) => {
			const clash = await db.query.blogPosts.findFirst({
				where: eq(blogPosts.slug, values.slug),
			});
			if (clash && clash.id !== rowId) {
				return {
					ok: false as const,
					error: "Another blog post already uses that slug.",
				};
			}
			const existing = rowId
				? await db.query.blogPosts.findFirst({
						where: eq(blogPosts.id, rowId),
					})
				: null;
			const publishedAt = existing?.publishedAt ?? (values.published ? new Date() : null);
			if (rowId) {
				await db
					.update(blogPosts)
					.set({ ...values, publishedAt })
					.where(eq(blogPosts.id, rowId));
			} else {
				await db.insert(blogPosts).values({ ...values, publishedAt });
			}
			return { ok: true as const };
		});
	});

export const deleteBlogPost = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(blogPosts).where(eq(blogPosts.id, data.id)));
		return { ok: true as const };
	});

/* ── Messages ── */
/* ── Payments (PayPal) ── */
export const listPayments = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(payments).orderBy(desc(payments.createdAt)).limit(200));
});

export const listMessages = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	return withDb((db) => db.select().from(messages).orderBy(desc(messages.createdAt)).limit(200));
});
export const setMessageRead = createServerFn({ method: "POST" })
	.validator((i: unknown) =>
		z.object({ id: z.number().int().positive(), read: z.boolean() }).parse(i),
	)
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) =>
			db.update(messages).set({ read: data.read }).where(eq(messages.id, data.id)),
		);
		return { ok: true as const };
	});
export const deleteMessage = createServerFn({ method: "POST" })
	.validator((i: unknown) => id.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(messages).where(eq(messages.id, data.id)));
		return { ok: true as const };
	});

/* ── Push notifications ── */
const pushToken = z.object({
	token: z.string().trim().min(20).max(4096),
	userAgent: z.string().max(400).default(""),
});

export const getPushStatus = createServerFn({ method: "GET" }).handler(async () => {
	await requireOwner();
	const { isPushConfigured } = await import("#/server/push");
	const [{ n }] = await withDb((db) => db.select({ n: count() }).from(pushTokens));
	return { configured: isPushConfigured(), devices: n };
});

export const registerPushToken = createServerFn({ method: "POST" })
	.validator((i: unknown) => pushToken.parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) =>
			db
				.insert(pushTokens)
				.values(data)
				.onConflictDoUpdate({
					target: pushTokens.token,
					set: { userAgent: data.userAgent },
				}),
		);
		return { ok: true as const };
	});

export const unregisterPushToken = createServerFn({ method: "POST" })
	.validator((i: unknown) => pushToken.pick({ token: true }).parse(i))
	.handler(async ({ data }) => {
		await requireOwner();
		await withDb((db) => db.delete(pushTokens).where(eq(pushTokens.token, data.token)));
		return { ok: true as const };
	});

export const sendTestPush = createServerFn({ method: "POST" }).handler(async () => {
	await requireOwner();
	const { notifyOwnerPush } = await import("#/server/push");
	const sent = await notifyOwnerPush({
		title: "Test notification",
		body: "Admin notifications are working.",
		url: "/admin",
	});
	return { sent };
});
