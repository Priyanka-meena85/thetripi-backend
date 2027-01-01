import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["node_modules", ".next", "src/generated", "next-env.d.ts"] },
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
);
