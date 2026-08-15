// Ambient declarations so VS Code's default TypeScript checker (not the
// Deno extension) stops flagging Deno-only globals and remote URL imports
// as errors. This has zero effect on the actual deployment — Deno's own
// runtime ignores .d.ts files and resolves Deno/https imports natively.

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

declare module 'https://esm.sh/@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js';
}