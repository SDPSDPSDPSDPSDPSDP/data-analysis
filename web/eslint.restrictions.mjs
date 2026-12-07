// Import and env access boundaries from the AGENTS.md hard rules, spread into eslint.config.mjs.
export const restrictions = [
  {
    // Env only via typed getters in src/lib/env.ts. middleware.js is bundled alone by Vercel Routing Middleware
    // (not Next), so it reads its own env and checks it itself.
    ignores: ["src/lib/env.ts", "middleware.js"],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Read env via the typed getters in src/lib/env.ts.",
        },
      ],
    },
  },
  {
    files: ["src/components/ui/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/components/domain/*", "@/lib/data/*"],
              message: "ui/ is dumb primitives only. No data or domain imports.",
            },
            {
              group: ["@/lib/pyodide", "**/lib/pyodide"],
              message: "ui/ is dumb primitives only. No Pyodide calls.",
            },
          ],
        },
      ],
    },
  },
];
