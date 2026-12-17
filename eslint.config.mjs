import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Entre módulos solo se importa por su API pública (src/modules/<m>/index.ts).
const moduleInternals = {
  group: ["@/modules/*/*", "**/modules/*/{domain,application,infrastructure,ui}/**"],
  message: "Importá el módulo por su API pública: '@/modules/<modulo>'.",
};

const supabase = {
  group: ["@supabase/*"],
  message: "Supabase solo se usa en infrastructure/ de cada módulo o en shared/lib.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),

  // Reglas de dependencia (ver doc de arquitectura, "Estructura del proyecto").
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [moduleInternals] }],
    },
  },
  {
    // app/ no habla con Supabase: llama a casos de uso o queries de los módulos.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [moduleInternals, supabase] }],
    },
  },
  {
    // El dominio es TypeScript puro: sin React, Next, Supabase ni capas externas.
    files: ["src/modules/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            moduleInternals,
            supabase,
            { group: ["react", "react-dom", "next", "next/*"], message: "El dominio no conoce a React ni a Next." },
            {
              group: ["../application/**", "../infrastructure/**", "../ui/**", "@/shared/lib/**", "@/shared/ui/**"],
              message: "domain solo depende de sí mismo y de @/shared/kernel.",
            },
          ],
        },
      ],
    },
  },
  {
    // application orquesta el dominio; no conoce la UI ni adaptadores concretos.
    files: ["src/modules/*/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            moduleInternals,
            supabase,
            { group: ["../ui/**", "@/shared/ui/**"], message: "application no depende de la UI." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
