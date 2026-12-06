import { build } from "esbuild";
await build({
  entryPoints: ["scene/current.mjs"],
  bundle: true,
  minify: true,
  format: "esm",
  outfile: "public/current-field.mjs",
  legalComments: "eof",
  target: "es2020",
});
