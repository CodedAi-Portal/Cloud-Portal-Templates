// Tells the browser how to reach Supabase, and which settings are missing.
// Never returns the OpenAI key itself, only whether one is set.

export default async () => {
  const env = (name) => Netlify.env.get(name) || "";

  const body = {
    supabaseUrl: env("SUPABASE_URL"),
    supabaseAnonKey: env("SUPABASE_ANON_KEY"),
    model: env("OPENAI_MODEL"),
    hasOpenAIKey: Boolean(env("OPENAI_API_KEY")),
    hasModel: Boolean(env("OPENAI_MODEL")),
  };

  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};

export const config = { path: "/api/config" };
