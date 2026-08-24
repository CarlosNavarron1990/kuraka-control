# Git merge discipline (kuraka-control)

From REQ-20260824-INT: a `git stash` run DURING an in-progress merge deleted
`MERGE_HEAD`. Uncaught, the "merge" commit would have carried ONE parent and
git would never have recorded the branch as integrated — in a cycle whose
entire goal was integrating that branch. The orchestrator detected it while
verifying (not from the agent's report), restored `MERGE_HEAD`, and `6f4ba83`
kept its two parents (`git rev-list --parents -n 1 6f4ba83`).

Rules (developers AND orchestrator):

1. While `MERGE_HEAD` exists, NEVER run `git stash`, `git checkout <branch>`,
   or `git rebase` — they mutate or destroy merge state. Park work-in-progress
   by copying files to the scratchpad instead.
2. Before committing a merge:
   `test -f "$(git rev-parse --git-dir)/MERGE_HEAD"` must succeed.
   After committing: `git rev-list --parents -n 1 HEAD` must list TWO parents.
   Both are 0-token orchestrator checks — run them, don't assume them.
3. This repo is a git **submodule** of the vault: `.git` is a FILE containing
   `gitdir: ../.git/modules/kuraka-control`, not a directory. Any command,
   script, or path assumption that treats `.git/` as a directory
   (`test -d .git`, manual `.git/MERGE_HEAD` paths) fails here — always
   resolve through `git rev-parse --git-dir`.
4. A stash created as a workaround is dropped in the same cycle, once a diff
   confirms its content is fully represented in the tree
   (`git stash show -p stash@{0}`, then `git stash drop`). A forgotten stash
   is a standing ambiguity about what actually merged.
