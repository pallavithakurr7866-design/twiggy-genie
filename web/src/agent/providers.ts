import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { ModelChoice } from './turn';

/** Providers with a key, in the order set by LLM_ORDER. Later ones are fallbacks. */
export function configuredModels(env: NodeJS.ProcessEnv = process.env): ModelChoice[] {
  const build: Record<string, () => ModelChoice | undefined> = {
    gemini: () => {
      const id = env['GEMINI_MODEL'] || 'gemini-3.5-flash-lite';
      return env['GEMINI_API_KEY']
        ? {
            name: `google/${id}`,
            model: createGoogleGenerativeAI({ apiKey: env['GEMINI_API_KEY'] })(id),
          }
        : undefined;
    },
    groq: () => {
      const id = env['GROQ_MODEL'] || 'openai/gpt-oss-120b';
      return env['GROQ_API_KEY']
        ? { name: `groq/${id}`, model: createGroq({ apiKey: env['GROQ_API_KEY'] })(id) }
        : undefined;
    },
    openrouter: () => {
      const id = env['OPENROUTER_MODEL'] || 'nvidia/nemotron-3.5-lightning:free';
      return env['OPENROUTER_API_KEY']
        ? {
            name: `openrouter/${id}`,
            model: createOpenRouter({ apiKey: env['OPENROUTER_API_KEY'] }).chat(id),
          }
        : undefined;
    },
    cloudflare: () => {
      const id = env['CLOUDFLARE_MODEL'] || '@cf/google/gemma-4-26b-a4b-it';
      const account = env['CLOUDFLARE_ACCOUNT_ID'];
      const apiKey = env['CLOUDFLARE_API_TOKEN'];
      if (!account || !apiKey) return undefined;
      const provider = createOpenAICompatible({
        name: 'workers-ai',
        apiKey,
        baseURL: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/v1`,
        includeUsage: true,
      });
      return { name: `cloudflare/${id}`, model: provider(id) };
    },
  };
  return (env['LLM_ORDER'] || 'gemini,groq,openrouter,cloudflare')
    .split(',')
    .map((name) => build[name.trim()]?.())
    .filter((choice): choice is ModelChoice => choice !== undefined);
}
