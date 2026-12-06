import next from "eslint-config-next/core-web-vitals";
const config = [
  ...next,
  { ignores: [".next/**", "dist/**", "public/current-field.mjs", "node_modules/**"] },
  {
    rules: {
      "@next/next/no-img-element": "off",
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  {
    files: ["scripts/export.jsx", "pages/_document.jsx"],
    rules: {
      "@next/next/no-head-element": "off",
      "@next/next/no-css-tags": "off",
    },
  },
];

export default config;
