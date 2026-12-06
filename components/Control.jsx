import { useState } from "react";
export default function Control() {
  const [payload, setPayload] = useState(null),
    [msg, setMsg] = useState("");
  async function refresh() {
    try {
      const r = await fetch("/api/control");
      if (!r.ok) throw Error();
      setPayload(await r.json());
      setMsg("");
    } catch {
      setMsg("Settings could not be loaded.");
    }
  }
  async function save(e) {
    e.preventDefault();
    const r = await fetch("/api/control", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload.settings),
    });
    const body = await r.json();
    if (!r.ok) return setMsg(body.error || "Save failed.");
    await refresh();
    setMsg("Settings saved.");
  }
  const s = payload?.settings;
  function change(key, v) {
    setPayload({ ...payload, settings: { ...s, [key]: v } });
  }
  return (
    <details
      className="tool-group"
      onToggle={(e) => {
        if (e.currentTarget.open && !payload) refresh();
      }}
    >
      <summary>Site settings, newsletter & audit history</summary>
      {s && (
        <>
          <form onSubmit={save} className="contact-box">
            {Object.entries({
              theme: ["Carbon", "Paper", "Midnight"],
              pdf: ["atlas", "editorial", "classic"],
              provider: [
                "openai",
                "anthropic",
                "groq",
                "xai",
                "deepseek",
                "gemini",
              ],
            }).map(([key, values]) => (
              <label key={key}>
                {
                  {
                    theme: "Site design",
                    pdf: "Default PDF design",
                    provider: "AI provider",
                  }[key]
                }
                <select
                  value={s[key]}
                  onChange={(e) => change(key, e.target.value)}
                >
                  {values.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Approved model
              <select
                value={s.model}
                onChange={(e) => change("model", e.target.value)}
              >
                <option value="">Select model</option>
                {payload.models
                  .filter((x) => x.startsWith(s.provider + "/"))
                  .map((x) => (
                    <option key={x} value={x.slice(s.provider.length + 1)}>
                      {x.slice(s.provider.length + 1)}
                    </option>
                  ))}
              </select>
            </label>
            {Object.entries({
              assistant: "Enable paid AI answers",
              turnstile: "Require Turnstile on AI requests",
              cloudflare: "Enable trusted Cloudflare proxy mode",
            }).map(([k, v]) => (
              <label key={k} className="consent">
                <input
                  type="checkbox"
                  checked={s[k]}
                  onChange={(e) => change(k, e.target.checked)}
                />
                {v}
              </label>
            ))}
            <button className="btn primary">Save site settings</button>
          </form>
          <h3>AI usage reservations</h3>
          {payload.usage.length ? (
            payload.usage.map((u) => (
              <p key={u.period}>
                {u.period} · {u.calls} requests · USD{" "}
                {(Number(u.micros) / 1e6).toFixed(4)} reserved
              </p>
            ))
          ) : (
            <p>No paid requests in the current period.</p>
          )}
          <h3>Newsletter delivery</h3>
          <p>
            {payload.mail.subscribers} confirmed subscribers ·{" "}
            {payload.mail.queued} queued · {payload.mail.failed} failed
          </p>
          {Number(payload.mail.failed) > 0 && (
            <button
              onClick={async () => {
                const r = await fetch("/api/control", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "retry-mail" }),
                });
                if (r.ok) await refresh();
                else setMsg("Retry failed.");
              }}
            >
              Retry failed deliveries
            </button>
          )}
          <h3>Recent audit events</h3>
          <button onClick={refresh}>Refresh</button>
          <ol>
            {payload.events.map((v, i) => (
              <li key={i}>
                {new Date(v.at).toLocaleString()} · {v.actor} · {v.action}
                <small> {JSON.stringify(v.detail)}</small>
              </li>
            ))}
          </ol>
        </>
      )}
      <p role="status">{msg}</p>
    </details>
  );
}
