import Head from "next/head";
import Studio from "../components/Studio";
import { session } from "../lib/auth";
import { readAdmin } from "../lib/store.mjs";
export async function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  const who = (await session(req, res))?.identity;
  return {
    props: {
      who: who || null,
      initial: who ? await readAdmin() : null,
      providers: [
        process.env.GOOGLE_CLIENT_ID && "google",
        process.env.GITHUB_ID && "github",
      ].filter(Boolean),
    },
  };
}
export default function Admin(props) {
  return (
    <>
      <Head>
        <title>Portfolio Studio</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <Studio {...props} />
    </>
  );
}
