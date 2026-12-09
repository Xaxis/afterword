import { handleMcp } from "@/server/mcp/http";

/** Afterword as an MCP server, for Claude and ChatGPT (src/server/mcp). */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = handleMcp;
export const GET = handleMcp;
export const DELETE = handleMcp;
