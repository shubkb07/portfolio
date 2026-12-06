import { readFile } from "node:fs/promises";
import { model } from "../lib/model.mjs";
export async function sample() {
  const read = async (p) =>
    JSON.parse(
      await readFile(new URL("../data/" + p, import.meta.url), "utf8"),
    );
  const d = await read("seed.json"),
    legacy = await read("legacy.json");
  legacy.skills.frameworks = [
    ...new Set([
      ...legacy.skills.frameworks,
      "Node.js",
      "Express",
      "Expo",
      "React Native",
    ]),
  ];
  legacy.skills.databases.push("Redis");
  return model.parse({
    ...d,
    profile: {
      ...d.profile,
      brand: "shubkb",
      domain: ".me",
      terminalStack: ["Next.js", "Node.js"],
      database: "PostgreSQL",
      cache: "Redis",
    },
    experience: [...d.experience, ...legacy.experience],
    legacy,
  });
}
