import { readPublic } from "../../lib/store.mjs";
import { documents } from "../../lib/knowledge.mjs";
export default async function handler(req, res) {
  const d = await readPublic(),
    base = new URL(process.env.NEXTAUTH_URL).origin;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.send(
    d
      ? "# " +
          d.profile.name +
          "\n\n" +
          d.profile.intro +
          "\n\n" +
          documents(d)
            .map((x) => "- [" + x.title + "](" + base + x.path + ")")
            .join("\n") +
          "\n\nPublic search MCP: " +
          base +
          "/mcp\n"
      : "# Portfolio\n",
  );
}
