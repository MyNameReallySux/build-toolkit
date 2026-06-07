// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { createStarlightTypeDocPlugin } from "starlight-typedoc";

// One TypeDoc instance per package so each gets its own sidebar group
// and output directory under /api.
const [envTypeDoc, envTypeDocSidebarGroup] = createStarlightTypeDocPlugin();
const [webpackBlocksTypeDoc, webpackBlocksTypeDocSidebarGroup] = createStarlightTypeDocPlugin();
const [sassTokensTypeDoc, sassTokensTypeDocSidebarGroup] = createStarlightTypeDocPlugin();

/** Shared TypeDoc options. */
const typeDoc = {
  readme: "none",
  excludePrivate: true,
  excludeInternal: true,
};

export default defineConfig({
  site: "https://example.com", // TODO: set once the docs host exists
  integrations: [
    starlight({
      title: "build-toolkit",
      description:
        "Composable webpack blocks, runtime env injection, and YAML design tokens for Sass.",
      social: [
        {
          icon: "github",
          label: "GitHub",
          // TODO: update once the GitHub repository exists
          href: "https://github.com/chriscoppola/build-toolkit",
        },
      ],
      sidebar: [
        {
          label: "Guides",
          items: [
            { label: "Getting Started", slug: "guides/getting-started" },
            { label: "Env & Runtime Config", slug: "guides/env" },
            { label: "Webpack Blocks", slug: "guides/webpack-blocks" },
            { label: "Sass Design Tokens", slug: "guides/sass-tokens" },
          ],
        },
        {
          label: "API Reference",
          items: [
            envTypeDocSidebarGroup,
            webpackBlocksTypeDocSidebarGroup,
            sassTokensTypeDocSidebarGroup,
          ],
        },
      ],
      plugins: [
        envTypeDoc({
          entryPoints: ["../packages/env/src/index.ts"],
          tsconfig: "../packages/env/tsconfig.json",
          output: "api/env",
          sidebar: { label: "@build-toolkit/env" },
          typeDoc,
        }),
        webpackBlocksTypeDoc({
          entryPoints: ["../packages/webpack-blocks/src/index.ts"],
          tsconfig: "../packages/webpack-blocks/tsconfig.json",
          output: "api/webpack-blocks",
          sidebar: { label: "@build-toolkit/webpack-blocks" },
          typeDoc,
        }),
        sassTokensTypeDoc({
          entryPoints: ["../packages/sass-tokens/src/index.ts"],
          tsconfig: "../packages/sass-tokens/tsconfig.json",
          output: "api/sass-tokens",
          sidebar: { label: "@build-toolkit/sass-tokens" },
          typeDoc,
        }),
      ],
      customCss: ["./src/styles/theme.css"],
    }),
  ],
});
