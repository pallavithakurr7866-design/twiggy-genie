# Deployment

One Ubuntu 24.04 VM with 8 GB of memory (for example AWS EC2 or Lightsail). Images are built on the VM.

The live site runs on an EC2 `m7i-flex.large` with a 40 GB disk, 4 GB of swap and an Elastic IP. New AWS
accounts may be refused the 4 GB and 8 GB Lightsail plans; EC2 worked on the same account.

1. Create the VM, give it a static IP, open ports 22, 80 and 443.
2. Copy the project to it and run:

```bash
bash ops/scripts/deploy.sh 203-0-113-10.sslip.io   # your IP with dashes, or your own domain
```

The script installs Docker if missing, creates `.env` with fresh secrets, sets the host name and
starts everything. It then stops if no model key is set: add at least one of `GEMINI_API_KEY`,
`GROQ_API_KEY`, `OPENROUTER_API_KEY`, or the two `CLOUDFLARE_` values to `.env` and run it again.

3. Check it:

```bash
bash ops/scripts/smoke.sh https://203-0-113-10.sslip.io
```

## Website on Vercel (optional)

The VM already serves the website. Vercel can serve the pages as well: it forwards `/api/*`, `/mcp` and
`/health/*` to the VM ([next.config.ts](../web/next.config.ts)), so it holds no database login, secret
or model key.

1. Create a project with root directory `web` and Node 26. [vercel.json](../web/vercel.json) has the build commands.
2. Set `BACKEND_URL` to the VM's address, for example `https://203-0-113-10.sslip.io`.
3. From the repository root, run `vercel deploy --prod`, then `bash ops/scripts/smoke.sh https://<project>.vercel.app`.

Deploy the VM first when a change touches both. Pushing to GitHub does not deploy either one.

## Operating

| Task | Command |
|---|---|
| Status | `docker compose --env-file .env -f ops/compose.yml ps` |
| Logs | `docker compose --env-file .env -f ops/compose.yml logs -f web` |
| Update | copy the new files, run `deploy.sh` again |
| Backup | `docker compose --env-file .env -f ops/compose.yml exec postgres pg_dump -U postgres twiggy > backup.sql` |
| Stop | `docker compose --env-file .env -f ops/compose.yml down` (keeps data) |

Caddy gets and renews the certificate itself. A VM that runs costs money until it is deleted.
