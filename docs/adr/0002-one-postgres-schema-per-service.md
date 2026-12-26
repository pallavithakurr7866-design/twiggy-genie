# 2. One Postgres, a schema and login per service

**Status:** accepted

**Context.** One VM, but services should not read each other's data.

**Decision.** One Postgres with a schema and role per service. Redis holds rate-limit counters only;
anything that affects money or consent stays in Postgres.

**Consequences.** Cheap to run and isolated by permissions. One database is a single point of failure.
