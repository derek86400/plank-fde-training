---
name: pr-review
description: Reviews a pull request or the current branch with the bug-hunter, performance-reviewer, and security-reviewer agents, then writes one merged review. Use when the user runs /pr-review or asks for a pull request review.
disable-model-invocation: true
---

# /pr-review [n]

Given a pull request number, the diff comes from `gh pr diff <n>`. Without one, it comes from `git diff main...HEAD`.

## Diff command

- If `$ARGUMENTS` is a pull request number, the diff command is `gh pr diff $ARGUMENTS`.
- If no pull request number was given, the diff command is `git diff main...HEAD`.

Do not run the diff command yourself. Do not paste a diff into the agent prompts.

## Reviewers

Launch these 3 agents. Tell each agent which command gives the diff. Each agent runs that command itself.

- `bug-hunter`
- `performance-reviewer`
- `security-reviewer`

Give every agent the same diff command and ask it to review that diff from its own angle.

## Review

After the 3 agents return, write one review:

- Group the findings by severity, most severe first.
- Merge duplicates that describe the same file, line, and problem.
- Keep each finding's file, line, and one-line fix.
- End with a verdict.
