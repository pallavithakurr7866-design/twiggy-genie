# 7. Several free model providers with fallback

**Status:** accepted

**Context.** Only free tiers, which run out.

**Decision.** Gemini, Groq, OpenRouter, then Cloudflare, through one SDK. Switch only if the failed
attempt changed nothing. Record the model on every turn.

**Consequences.** Fewer outages; behaviour differs between models, so evaluation reports name the model.
