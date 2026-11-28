import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "#/server/auth";
import { createPortfolioMcp } from "#/server/mcp-server";
import { allowRateLimit } from "#/server/rate-limit";
import { handleMcpRequest } from "#/utils/mcp-handler";

const PUBLIC_MCP_LIMIT = 120;
const OWNER_MCP_LIMIT = 600;
const MCP_WINDOW_MS = 60_000;

/** True when the request carries `Authorization: Bearer <MCP_TOKEN>`. */
function isOwner(request: Request): boolean {
	const token = process.env.MCP_TOKEN;
	const header = request.headers.get("authorization") ?? "";
	if (!token || token.length < 32 || !header.startsWith("Bearer ")) return false;
	return timingSafeEqual(header.slice(7), token);
}

export const Route = createFileRoute("/mcp")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				const ip =
					request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
					request.headers.get("x-real-ip") ||
					undefined;
				const hasAuth = request.headers.has("authorization");
				const owner = isOwner(request);
				if (hasAuth && !owner) {
					if (!allowRateLimit("mcp-auth-fail", ip, 20, MCP_WINDOW_MS)) {
						return Response.json({ error: "Too many requests" }, { status: 429 });
					}
					return Response.json({ error: "Invalid token" }, { status: 401 });
				}
				const allowed = owner
					? allowRateLimit("mcp-owner", ip, OWNER_MCP_LIMIT, MCP_WINDOW_MS)
					: allowRateLimit("mcp-public", ip, PUBLIC_MCP_LIMIT, MCP_WINDOW_MS);
				if (!allowed) {
					return Response.json({ error: "Too many requests" }, { status: 429 });
				}
				return handleMcpRequest(request, createPortfolioMcp({ owner }));
			},
		},
	},
});
