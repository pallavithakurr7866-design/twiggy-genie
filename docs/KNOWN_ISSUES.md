# Known issues and limits

## Safety

- A client with an ordinary token and no elicitation can call `preview_order` and `place_order` itself.
  The server cannot tell whether a person saw the summary.
- Genie's model can cancel an order or replace a cart from another restaurant without a code-level
  yes. The prompt tells it to ask.
- Allergen tags are whatever the dataset declares; there is no ingredient list.
- Restaurant and dish names reach the model as data.
- Group orders warn about the host's budget but do not block.

## Genie on backup models

- When the first provider is out of quota, the backup models sometimes ask for a preference without
  looking up the restaurant that was named (cases I06, X15, X16), or list options instead of going on
  to the order summary (X12, I23, I28). Nothing is ordered in those cases.
- A backup model added one portion when two were asked for (I36). The summary shows the quantity
  before the person says yes.

## Product

- Payment is simulated cash on delivery; no fees or tax.
- Orders are accepted outside listed hours unless `ENFORCE_OPENING_HOURS=true`; `is_open` is always
  respected.
- ETA ignores traffic and rider availability.
- Voice input depends on the browser's speech recognition.
- Free model quotas run out; replies then fall back to another model or fail politely.

## Engineering

- `web` must run as one instance (in-memory chat limit and turn lock).
- Through Vercel the VM sees Vercel's addresses, so visitors can share the per-address limits (10 sign-ups
  a minute). The VM's own address is not affected.
- Old chats are deleted only when `web` starts.
- No Content-Security-Policy or HSTS header. No OAuth.
- The browser-test and evaluation suites call real models, so results can vary between runs.
- On Windows, a local `pnpm build` may warn about a symlink in the web bundle. The Docker build is
  unaffected.
- Cost is not priced in evaluation reports: `quality/evals/prices.json` is empty.

## Not verified

- Claude Desktop and Cursor were not installed on the build machine.
- `deploy.sh` has been run on one cloud VM only (AWS EC2 `m7i-flex.large`, Ubuntu 24.04).
