import Head from "next/head";
export async function getServerSideProps({ res, query }) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  return {
    props: {
      mode: ["confirm", "unsubscribe"].includes(query.mode) ? query.mode : null,
      token: String(query.token || "").slice(0, 180),
    },
  };
}
export default function Newsletter({ mode, token }) {
  return (
    <main className="shell inside article">
      <Head>
        <title>Newsletter preferences</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <a href="/blog/">Blog</a>
      <h1>Newsletter preferences</h1>
      {mode ? (
        <form data-send="" method="post" action={"/api/messages/" + mode}>
          <input type="hidden" name="token" value={token} />
          <button className="btn primary">
            {mode === "confirm" ? "Confirm my subscription" : "Unsubscribe"}
          </button>
          <p role="status" />
        </form>
      ) : (
        <a href="/contact/#newsletter">Subscribe to new articles</a>
      )}
    </main>
  );
}
