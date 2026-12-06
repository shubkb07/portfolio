import { Html, Head, Main, NextScript } from "next/document";
export default function Document({ __NEXT_DATA__ }) {
  return (
    <Html lang="en">
      <Head>
        {["/admin", "/newsletter"].includes(__NEXT_DATA__?.page) ? (
          <>
            <link rel="stylesheet" href="/site.css" />
            <link rel="stylesheet" href="/extras.css" />
            <link rel="stylesheet" href="/studio.css" />
          </>
        ) : (
          <link rel="stylesheet" href="/current.css" />
        )}
        <link rel="icon" href="/icon-192.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#101112" />
      </Head>
      <body>
        <Main />
        <NextScript />
        <script defer src="/site.js" />
        <script defer src="/experience.js" />
        <script defer src="/current.js" />
      </body>
    </Html>
  );
}
