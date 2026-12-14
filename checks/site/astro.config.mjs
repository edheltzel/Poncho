import { defineConfig } from "astro/config";

export default defineConfig({ compressHTML: false, outDir: "../out/astro", vite: { server: { fs: { allow: ["../.."] } } } });
