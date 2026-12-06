import { useState, useEffect } from "react";
async function loadControl(demo) {
  if (demo) {
    return {
      settings: JSON.parse(localStorage.getItem("demo-settings") || "null") || {
        theme: "Carbon",
        pdf: "atlas",
        assistant: false,
        provider: "openai",
        model: "",
        cloudflare: false,
        turnstile: false,
      },
      usage: [],
      events: [],
      models: [],
      mail: { subscribers: 0, failed: 0, queued: 0 },
    };
  }
  const r = await fetch("/api/control");
  if (!r.ok) throw Error();
  return r.json();
}
export default function Control({ section, demo }) {
  const [payload, setPayload] = useState(null),
    [msg, setMsg] = useState("");
  async function refresh() {
    try {
      setPayload(await loadControl(demo));
      setMsg("");
    } catch {
      setMsg("Settings could not be loaded.");
    }
  }
  async function save(e) {
    e.preventDefault();
    if (demo) {
      localStorage.setItem("demo-settings", JSON.stringify(payload.settings));
      setMsg("Preview preferences saved locally.");
      return;
    }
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
  useEffect(() => {
    let active = true;
    loadControl(demo)
      .then((result) => {
        if (active) setPayload(result);
      })
      .catch(() => {
        if (active) setMsg("Settings could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [demo]);
  const s = payload?.settings;
  function change(key, v) {
    setPayload({ ...payload, settings: { ...s, [key]: v } });
  }
  return (
    <section className="sheet">
      {demo && (
        <p>Preview mode · Live usage and activity are available on your VPS.</p>
      )}
      {!payload && !msg && <p>Loading…</p>}
      {s && (
        <>
          {["appearance", "assistant"].includes(section) && (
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
              })
                .filter(([key]) =>
                  section === "appearance"
                    ? key !== "provider"
                    : key === "provider",
                )
                .map(([key, values]) => (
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
                      onChange={(e) =>
                        key === "provider"
                          ? setPayload({
                              ...payload,
                              settings: {
                                ...s,
                                provider: e.target.value,
                                model: "",
                              },
                            })
                          : change(key, e.target.value)
                      }
                    >
                      {values.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}
              {section === "assistant" && (
                <>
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
                          <option
                            key={x}
                            value={x.slice(s.provider.length + 1)}
                          >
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
                </>
              )}
              <button className="primary">Save site settings</button>
            </form>
          )}
          {section === "assistant" && (
            <>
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
            </>
          )}
          {section === "newsletter" && (
            <>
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
            </>
          )}
          {section === "audit" && (
            <>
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
        </>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
