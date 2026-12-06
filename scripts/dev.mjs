import { spawn } from "node:child_process";
const args = process.argv.slice(2);
if (
  process.env.SITES_MANAGED_LINUX_CONTAINER === "1" &&
  !process.env.DATABASE_URL
) {
  const port = args[args.indexOf("--port") + 1] || process.env.PORT || "3000";
  const child = spawn(
    "python3",
    [
      "-m",
      "http.server",
      String(/^\d+$/.test(port) ? port : process.env.PORT || 3000),
      "--bind",
      "0.0.0.0",
      "--directory",
      "dist",
    ],
    { stdio: "inherit" },
  );
  child.on("exit", (code) => process.exit(code || 0));
} else {
  const child = spawn("next", ["dev", "--webpack", ...args], {
    stdio: "inherit",
  });
  child.on("exit", (code) => process.exit(code || 0));
}
