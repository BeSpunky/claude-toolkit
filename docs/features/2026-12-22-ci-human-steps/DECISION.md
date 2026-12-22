---
effort: ci-human-steps
summary: The CI set-up steps a person must do are always told, and told in a form that works - secrets typed in their own terminal, and a step never recorded as given when it was not printed.
---

# CI human steps: told, and told in a form that works

## Observed before fixing

- `gh secret set X --env production` (gh 2.46.0), with a fake token against a repository that does not exist:
  standard input empty → it goes on with an empty value (it reached the request for the public key); standard input held
  open → it hangs (killed at 6 s); under a pseudo-terminal → `? Paste your secret`. So `!` never asks.
- The generator cases written first: beside a project's own workflow the marker recorded the step, printed nothing, and
  after that workflow was deleted the next run printed nothing either. The rollback step was skipped the same way.

## Decisions

- **The secret step names the user's own terminal**, from one function (`setSecretInTerminal`) that Postgres, Supabase's URL and
  Supabase's access token all use, so no provider spells the command itself.
- **`! bash tools/setup-gcp.sh` stays.** It never prompts: no `read` from the user, every change is `gcloud … --quiet`, and every read has its
  standard error off, where gcloud does not prompt. What it refuses without, `gcloud auth login`, does prompt, so that
  message now says "in your own terminal".
- **The record means "told", not "rendered".** A step that cannot be acted on yet leaves the record at what was last told, so it is
  still owed. It can be acted on when the provider's own files are the house's (the step runs them), or, for a
  provider with none, when the house workflow exists.
  - *Rejected: print it always.* Beside the project's own pipeline nothing reads `POSTGRES_DEPLOY_URL_<ENV>`, so "its deploy
    fails until it is set" would be false, and would ask for a production URL in a secret nobody uses.
  - *Rejected: a "pending step" field in the marker.* The absence of a record already says it.
- **A rollback does not wait for a workflow**: what was set up is live. It needs only the tool it runs.
- **A migration is owed** (0.60.1 `retell-ci-setup-steps`). Markers already hold unprinted steps, and printed ones that could not
  work, and cannot say which is which. Every Postgres and Supabase record goes, so the step is told once more; the
  cost for someone who set the secret properly is one redundant step, and the log says to ignore it. Firebase's goes only
  where the project's own file sat at `tools/setup-gcp.sh`, and never for an environment set up or retired, whose record is
  what a rollback is offered from. (The first version spared Firebase altogether, on the claim that its step was always
  printed; the review reproduced the case where it was not.)
- **A lost marker does not lose a rollback.** With no record at all, an environment whose setup is recorded as applied is
  recorded again even though nothing was told this run: the review found that it otherwise dropped out for good.
- **The generator test harness filled `ctx.logs` only after a case finished**, so every `ctx.mark` taken mid-run was 0 and
  one assertion compared an always-empty list. It is live now.

## Dogfood (0.59.1, on throwaway branches, before the bump was committed)

- The reported scenario on a real project: created and given the `ci` layer by the released 0.59.0 beside its own
  workflow, which recorded the Postgres step and printed nothing; upgraded with this branch (record dropped, nothing
  printed); own workflow deleted and upgraded (the step printed once, in its terminal form); upgraded again (quiet).
- The toolkit's own `upgrade --local`: only what 0.57.3 → 0.59.x already owed this repo.
- `tools/dogfood-consumer`: no failures on the consumer, Postgres, Supabase and four preset roads. The real database boots were
  skipped: this machine's OS has no pinned server build. The change touches no boot code.
