import { Html, Head, Main, NextScript } from "next/document";
export default function Document({ __NEXT_DATA__ }) {
  return (
    <Html lang="en">
      <Head>
        {__NEXT_DATA__?.page === "/admin" ? (
          <link rel="stylesheet" href="/desk.css" />
        ) : __NEXT_DATA__?.page === "/newsletter" ? (
          <>
            <link rel="stylesheet" href="/site.css" />
            <link rel="stylesheet" href="/extras.css" />
            <link rel="stylesheet" href="/studio.css" />
          </>
        ) : (
          <link rel="stylesheet" href="/current.css?v=9" />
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
        <script defer src="/current.js?v=9" />
      </body>
    </Html>
  );
}
