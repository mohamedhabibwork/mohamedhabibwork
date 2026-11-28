import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import Markdown from "react-markdown";
import {
	Alert,
	Badge,
	Button,
	Checkbox,
	ConfirmButton,
	EmptyState,
	Icon,
	IconButton,
	Input,
	LinesField,
	Modal,
	Select,
	Tabs,
	Textarea,
} from "#/design-system/ui";
import { useSave } from "#/design-system/use-save";
import { postHref, postLocale, readingMinutes, textDirection } from "#/lib/blog";
import {
	type BlogPostInput,
	deleteBlogPost,
	listBlogPostsAdmin,
	saveBlogPost,
} from "#/server/fn/admin";

export const Route = createFileRoute("/admin/blog")({
	loader: () => listBlogPostsAdmin(),
	component: AdminBlogPage,
});

const slugify = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

const blank = (): BlogPostInput => ({
	slug: "",
	title: "",
	excerpt: "",
	body: "",
	tags: [],
	coverUrl: "",
	published: false,
	translationOf: null,
});

function AdminBlogPage() {
	const rows = Route.useLoaderData();
	const router = useRouter();
	const [edit, setEdit] = useState<BlogPostInput | null>(null);
	const [mode, setMode] = useState<"write" | "preview">("write");
	const save = useSave();
	const fe = (k: string) => save.fieldErrors[k];

	return (
		<>
			<div className="admin-page-head">
				<div>
					<h1>Blog</h1>
					<p>Write in Markdown, keep drafts private, and pair English and Arabic translations.</p>
				</div>
				<Button
					leadingIcon="plus"
					onClick={() => {
						setMode("write");
						setEdit(blank());
					}}
				>
					New post
				</Button>
			</div>
			{rows.length === 0 ? (
				<EmptyState
					icon="edit"
					title="No blog posts yet"
					description="Write your first post in English or Arabic."
					action={
						<Button size="sm" onClick={() => setEdit(blank())}>
							New post
						</Button>
					}
				/>
			) : (
				<div className="admin-list">
					{rows.map((p) => {
						const locale = postLocale(p);
						const mins = readingMinutes(p.body);
						const paired = p.translationOf
							? rows.find((x) => x.id === p.translationOf)
							: rows.find((x) => x.translationOf === p.id);
						return (
							<div key={p.id} className="admin-row">
								<div className="admin-row__main">
									<div className="admin-row__title">
										{p.title}{" "}
										<span style={{ color: "var(--text-subtle)", fontWeight: 400 }}>
											· /{p.slug} · {mins} min
										</span>
									</div>
									<div className="admin-row__sub">
										{p.excerpt || "No excerpt"}
										{paired ? ` · Paired with /${paired.slug}` : ""}
									</div>
								</div>
								<Badge variant="info">{locale.toUpperCase()}</Badge>
								<Badge variant={p.published ? "success" : "neutral"} dot={p.published}>
									{p.published ? "Published" : "Draft"}
								</Badge>
								{p.published && (
									<a
										className="mh-iconbtn mh-iconbtn--sm"
										href={postHref({ slug: p.slug, locale })}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`View ${p.title}`}
										title="View live post"
									>
										<Icon name="external-link" size={16} />
									</a>
								)}
								<IconButton
									icon="edit"
									label={`Edit ${p.title}`}
									size="sm"
									onClick={() => {
										setMode("write");
										setEdit({
											id: p.id,
											slug: p.slug,
											title: p.title,
											excerpt: p.excerpt,
											body: p.body,
											tags: p.tags,
											coverUrl: p.coverUrl,
											published: p.published,
											translationOf: p.translationOf,
										});
									}}
								/>
								<ConfirmButton
									label="Delete"
									confirmTitle={`Delete "${p.title}"?`}
									confirmText="This permanently deletes the blog post."
									onConfirm={async () => {
										await deleteBlogPost({ data: { id: p.id } });
										router.invalidate();
									}}
								/>
							</div>
						);
					})}
				</div>
			)}
			{edit && (
				<Modal
					open
					title={edit.id ? `Edit ${edit.title}` : "New blog post"}
					onClose={() => setEdit(null)}
					footer={
						<>
							<Button variant="ghost" onClick={() => setEdit(null)}>
								Cancel
							</Button>
							<Button form="blog-form" type="submit" loading={save.saving}>
								Save
							</Button>
						</>
					}
				>
					<form
						id="blog-form"
						className="form-grid"
						onSubmit={async (e) => {
							e.preventDefault();
							const nextSlug = edit.slug || slugify(edit.title);
							const r = await save.run(() =>
								saveBlogPost({
									data: {
										...edit,
										slug: nextSlug,
										tags: edit.tags.map((t) => t.trim()).filter(Boolean),
									},
								}),
							);
							if (r && "ok" in r && r.ok) {
								setEdit(null);
								router.invalidate();
							}
						}}
					>
						{save.error && <Alert variant="danger">{save.error}</Alert>}
						<div className="form-grid-2">
							<Input
								label="Title"
								required
								dir={textDirection(edit.title)}
								value={edit.title}
								onChange={(e) => setEdit({ ...edit, title: e.target.value })}
								error={fe("title")}
							/>
							<Input
								label="Slug"
								required
								placeholder={slugify(edit.title) || "my-post-slug"}
								hint="Lowercase ASCII letters, numbers, and dashes."
								value={edit.slug}
								onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })}
								error={fe("slug")}
							/>
						</div>
						<Textarea
							label="Excerpt"
							rows={2}
							dir={textDirection(edit.excerpt || edit.title)}
							value={edit.excerpt}
							onChange={(e) => setEdit({ ...edit, excerpt: e.target.value })}
							error={fe("excerpt")}
						/>
						<Tabs
							label="Editor view"
							value={mode}
							onChange={setMode}
							items={[
								{ id: "write", label: "Markdown" },
								{ id: "preview", label: "Preview" },
							]}
						/>
						{mode === "write" ? (
							<Textarea
								label="Body (Markdown)"
								rows={12}
								dir={textDirection(edit.body || edit.title)}
								value={edit.body}
								onChange={(e) => setEdit({ ...edit, body: e.target.value })}
								error={fe("body")}
							/>
						) : (
							<div
								className="mh-card blog-post__body"
								dir={textDirection(edit.body || edit.title)}
								style={{ maxHeight: 360, overflow: "auto" }}
							>
								<Markdown>{edit.body || "*Nothing to preview yet.*"}</Markdown>
							</div>
						)}
						<div className="form-grid-2">
							<LinesField
								label="Tags"
								rows={3}
								value={edit.tags}
								onChange={(tags) => setEdit({ ...edit, tags })}
							/>
							<div className="form-grid">
								<Input
									label="Cover image URL"
									value={edit.coverUrl}
									onChange={(e) => setEdit({ ...edit, coverUrl: e.target.value })}
									error={fe("coverUrl")}
								/>
								<Select
									label="Translation of (optional)"
									value={edit.translationOf ? String(edit.translationOf) : ""}
									onChange={(e) =>
										setEdit({
											...edit,
											translationOf: e.target.value ? Number(e.target.value) : null,
										})
									}
									options={[
										{ value: "", label: "None (standalone)" },
										...rows
											.filter((r) => r.id !== edit.id)
											.map((r) => ({
												value: String(r.id),
												label: `${r.title} (/${r.slug})`,
											})),
									]}
								/>
							</div>
						</div>
						<Checkbox
							label="Published"
							description="Visible on /blog, RSS feed and sitemap."
							checked={edit.published}
							onChange={(e) => setEdit({ ...edit, published: e.target.checked })}
						/>
					</form>
				</Modal>
			)}
		</>
	);
}
