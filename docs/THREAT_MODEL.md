# Threat model

**Assets:** accounts, addresses, dietary and allergy data, the ability to place orders, model keys.
**Untrusted:** every client, every model output, every dataset text field.

| Threat | Mitigation | Remaining risk |
|---|---|---|
| Model orders without consent | Genie's model has no ordering tool; MCP needs a confirmation id; elicitation or website approval where available | A client with an ordinary token and no elicitation can preview and place by itself |
| Model picks unsafe food | Server rules on every step | Wrong tags in the data |
| Injected instructions in restaurant data | Descriptions never leave the database | Instructions inside a dish or restaurant *name* reach the model; it still cannot override server rules |
| Another user's cart or order | Identity only from the signed assertion; queries filtered by it | None known |
| Replayed or stolen confirmation id | Hashed, bound to user, cart, profile and total; single use; 10 minutes | A thief who also has the token can act as the user anyway |
| Stolen assistant token | Cannot change the account or place an order without website approval; revocable | Can read orders and change the cart |
| Guessing passwords | argon2id, login rate limit | Distributed guessing |
| Abuse of the eval token endpoint | 120/min per address; accounts have no email or password; tokens expire | Database growth from many addresses |
| Forged internal call | Internal routes not public; HMAC and Ed25519 | Anyone with `.env` can forge both |
| Model quota exhaustion | Per-user chat limit, several providers | A determined user can still use up free quota |
| Guessing a group order link | 96 random bits, 2 hour life, sign-in required | A shared link lets anyone signed in join |
