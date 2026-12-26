# Walkthrough questions

## Why does the confirmation id live in code and not in the prompt?

A prompt is a request to a model; it can be forgotten, argued with or overridden by text in the
data. A rule in the server cannot. `preview_order` creates a random id and stores only its hash,
bound to the user, the cart version, the profile version and the total. `place_order` checks all of
them again inside one transaction. So a model cannot order something that was never previewed, a
changed cart, a changed allergy profile or price, another user's cart, or the same order twice. It
also works for assistants we did not write.

What it does not do: prove a human said yes. For that the server uses elicitation or approval on
the website, and Genie asks and reads the answer in code.

## How does the agent decide whether to ask or to act?

- It **acts** when the request names something findable: search, pick, add, then preview. Preview is
  the question, since nothing is ordered without a yes.
- It **asks one question** when there is nothing to refer to ("make it two" with an empty cart),
  nothing to search on ("something nice"), or the thing asked for does not exist, in which case it
  offers the closest match and adds nothing.
- It **never decides** consent: code reads a clear yes or no; anything else is not a yes.

## One evaluation failure and what changed

With Groq as the model, turns failed because the model sent optional tool fields as `null`, for
example `"/cuisine: expected string, but got null"`, and the provider rejected the call. A person
saw an apology instead of food.

Change: the schemas Genie gives the model now accept `null` for optional fields, and the nulls are
removed before the MCP call (`lenient` and `withoutNulls` in `web/src/agent/tools.ts`). The MCP
server's own schemas are unchanged. Regression test: `web/tests/tools.test.ts`.

Impact: the failing call shape is now accepted and covered by the test. No before-and-after pass rate was measured.

## A second one: the checks passed and the replies were still wrong

The full run passed cases where an English request got a Hinglish or Hindi answer. The prompt said
"reply in the user's language and style, including Hinglish", and naming Hinglish nudged models into
using it. Now code decides the language of each turn (`replyLanguage`), the prompt states it, and the
evaluation has a `reply-language` check. Retested cases I04, I29, X14, X21 and X22 answered correctly.
