export function allowed(id, env = process.env) {
  const values = (key) =>
    (env[key] || "")
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
  return Boolean(
    id &&
    ((id.email && values("ADMIN_EMAILS").includes(id.email.toLowerCase())) ||
      (id.provider === "github" &&
        id.login &&
        values("ADMIN_GITHUB_USERS").includes(id.login.toLowerCase()))),
  );
}
