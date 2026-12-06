import { documents, retrieve } from "../../lib/knowledge.mjs";
import { readPublic, rate, pool } from "../../lib/store.mjs";
import { ipKey, getSettings } from "../../lib/platform.mjs";
export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };
const tool = {
  name: "search_portfolio",
  description:
    "Find public portfolio and published blog excerpts with source paths.",
  inputSchema: {
    type: "object",
    properties: { query: { type: "string", maxLength: 650 } },
    required: ["query"],
    additionalProperties: false,
  },
};
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (
    req.headers.origin &&
    req.headers.origin !== new URL(process.env.NEXTAUTH_URL).origin
  )
    return res.status(403).end();
  if (!(await rate("mcp:" + ipKey(req, await getSettings(pool)), 40, 60)))
    return res.status(429).end();
  const { id, method, params, jsonrpc } = req.body || {};
  const reply = (result) => res.json({ jsonrpc: "2.0", id, result }),
    err = (code, message) =>
      res.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
  if (jsonrpc !== "2.0" || typeof method !== "string")
    return err(-32600, "Invalid request");
  if (id === undefined) return res.status(202).end();
  if (method === "initialize")
    return reply({
      protocolVersion: "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: { name: "portfolio", version: "2.0" },
    });
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: [tool] });
  if (method === "tools/call") {
    const q = params?.arguments?.query;
    if (params?.name !== tool.name || typeof q !== "string" || q.length > 650)
      return err(-32602, "Invalid search");
    return reply({
      content: [
        {
          type: "text",
          text: JSON.stringify(retrieve(documents(await readPublic()), q)),
        },
      ],
    });
  }
  return err(-32601, "Method not found");
}
