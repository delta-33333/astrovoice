import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { kvDataAdapter } from "@vinext/cloudflare/cache/kv-data-adapter";

// Variables NEXT_PUBLIC_* (déjà publiques : envoyées à chaque navigateur) injectées au build
// si la CI ne les fournit pas. Les secrets serveur sont des secrets du Worker (docs/cloudflare.md).
const publicEnv = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "config/public-env.json"), "utf8")) as Record<string, string>;
for (const [key, value] of Object.entries(publicEnv)) {
  if (key.startsWith("NEXT_PUBLIC_") && !process.env[key]) process.env[key] = value;
}

export default defineConfig({
  resolve: {
    alias: {
      // Workers ne charge pas les addons natifs : éphémérides et fuseaux en JS pur (lib/cf/*).
      sweph: path.resolve(import.meta.dirname, "lib/cf/sweph-shim.ts"),
      "geo-tz": path.resolve(import.meta.dirname, "lib/cf/geo-tz-shim.ts"),
    },
  },
  plugins: [
    vinext({
      cache: { data: kvDataAdapter() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
