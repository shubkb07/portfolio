import { publicSettings } from "../lib/platform.mjs";
import { renderingSettings } from "../lib/store.mjs";
import Head from "next/head";
import { Portfolio } from "../components/Portfolio";
import { metaTags } from "../components/Meta";
import { readPublic } from "../lib/store.mjs";
import { routes } from "../lib/model.mjs";
export async function getServerSideProps({ params, res }) {
  const path = "/" + (params.path || []).map((s) => s + "/").join(""),
    d = await readPublic();
  res.setHeader("Cache-Control", "private,no-cache");
  if (!d) return path === "/" ? { props: { d: null } } : { notFound: true };
  if (!routes(d).includes(path)) return { notFound: true };
  const settings = await renderingSettings();
  if (settings.cloudflare)
    res.setHeader("Cache-Control", "public,max-age=0,s-maxage=30");
  return {
    props: {
      d,
      settings: publicSettings(settings),
      path,
      base: new URL(process.env.NEXTAUTH_URL).origin,
    },
  };
}
export default function Page({ d, path, base, settings }) {
  if (!d)
    return (
      <main className="shell inside">
        <Head>
          <title>Portfolio</title>
          <meta name="robots" content="noindex" />
        </Head>
        <h1>Portfolio</h1>
        <p>No portfolio has been published yet.</p>
        <a href="/admin/" className="btn secondary">
          Open studio
        </a>
      </main>
    );
  return (
    <>
      <Head>{metaTags(d, path, base)}</Head>
      <Portfolio d={d} path={path} settings={settings} />
    </>
  );
}

export const config = { unstable_runtimeJS: false };
