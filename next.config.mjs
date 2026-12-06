const config = {
  poweredByHeader: false,
  trailingSlash: true,
  serverExternalPackages: [
    "pdfkit",
    "pg",
    "formidable",
    "file-type",
    "@simplewebauthn/server",
  ],
  async rewrites() {
    return [
      { source: "/feed.xml", destination: "/api/feed" },
      { source: "/media/:id", destination: "/api/media?id=:id" },
      {
        source:
          "/downloads/:kind(resume|cv)-:layout(atlas|editorial|classic).pdf",
        destination: "/api/resume?kind=:kind&layout=:layout",
      },
      { source: "/llms.txt", destination: "/api/llms" },
      { source: "/mcp", destination: "/api/mcp" },
      { source: "/resume.pdf", destination: "/api/resume" },
      { source: "/sitemap.xml", destination: "/api/sitemap" },
      { source: "/robots.txt", destination: "/api/robots" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
          },
        ],
      },
    ];
  },
};

export default config;
