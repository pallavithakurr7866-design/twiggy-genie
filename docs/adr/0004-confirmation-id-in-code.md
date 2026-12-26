# 4. Consent is enforced by the server, not the prompt

**Status:** accepted

**Context.** A model can be talked into anything a prompt forbids.

**Decision.** place_order needs a single-use confirmation id from preview_order, bound to user, cart,
profile and total. Over-budget and high-value approvals count only after a recorded refusal. Genie's
model is not given the ordering tool at all.

**Consequences.** A stale, repeated or invented order is impossible. It still cannot prove that a
human read the summary when an outside client has no elicitation.
