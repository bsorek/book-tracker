#!/usr/bin/env python3
"""Recover the agent usage and cost of H1 runs that eh recorded without usage.

eh-v0.2 records usage only when the agent's argv asks for machine-readable output (`--json` for
Codex, `--output-format json` for the Claude reviewer). The Codex pass of H1 ran without either,
so `eh report` shows no usage. The agents' own session logs still hold the token counts:

- Codex writes one rollout file per `codex exec` run under ~/.codex/sessions. Its session_meta
  names the issue worktree, and its last token_count event holds the run's totals.
- Claude Code writes one transcript per review under ~/.claude/projects, in a directory named
  after the disposable review checkout, which carries the PR number.
- crew.py stores an estimated cost for every model call of the Define run in review.json.

Costs use list API rates (RATES below), so subscription usage is priced as if it were billed
through the API. Run from anywhere with Python 3.11 or later. `gh` maps PR numbers to issues.

    python3 scripts/h1_usage.py --crew-run ../craftiq/runs/brief-n_35k0p_ > docs/h1-usage.md
"""

import argparse
import json
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

# USD per million tokens. The gpt-6.2 rates match craftiq's rates.toml. Claude Sonnet 5.5 is
# Anthropic's list price; cache writes cost 1.25x input for the 5-minute cache and 2x input for
# the 1-hour cache. A model in PROVISIONAL has no confirmed rate: it borrows the rate of the
# model named, and the report says so.
RATES = {
    "gpt-6.2-sol": {"input": 2.00, "cached": 0.10, "output": 10.00},
    "gpt-6.2-astra": {"input": 8.00, "cached": 0.40, "output": 40.00},
    "claude-sonnet-5-5": {"input": 2.00, "cached": 0.10, "output": 10.00},
}
PROVISIONAL = {"gpt-6.3-astra": "gpt-6.2-astra"}
CACHE_WRITE_5M = 1.25
CACHE_WRITE_1H = 2.0

REPOSITORY = "bsorek/book-tracker"
WORKTREE = re.compile(r"book-tracker-eh-worktrees/(\d+)-")
REVIEW_DIR = re.compile(r"book-tracker-eh-worktrees-review-(\d+)-")


def read_jsonl(path):
    with open(path, encoding="utf-8") as lines:
        for line in lines:
            try:
                yield json.loads(line)
            except ValueError:
                continue


def rate(model):
    model = PROVISIONAL.get(model, model)
    if model not in RATES:
        sys.exit(f"h1_usage: no rate for model {model!r}; add it to RATES")
    return RATES[model]


def codex_runs(sessions):
    """Yield (issue, run) for each Codex rollout made in a book-tracker issue worktree."""
    for path in sorted(sessions.rglob("rollout-*.jsonl")):
        issue = model = started = totals = None
        for event in read_jsonl(path):
            payload = event.get("payload") or {}
            kind = event.get("type")
            if kind == "session_meta":
                match = WORKTREE.search(payload.get("cwd") or "")
                if not match:
                    break
                issue, started = int(match[1]), payload.get("timestamp")
            elif kind == "turn_context" and payload.get("model"):
                model = payload["model"]
            elif kind == "event_msg" and payload.get("type") == "token_count":
                totals = (payload.get("info") or {}).get("total_token_usage") or totals
        if issue is None or totals is None:
            continue
        prices = rate(model)
        cached = totals.get("cached_input_tokens", 0)
        uncached = totals["input_tokens"] - cached
        cost = (uncached * prices["input"] + cached * prices["cached"]
                + totals["output_tokens"] * prices["output"]) / 1e6
        yield issue, {"started": started, "model": model, "input": totals["input_tokens"],
                      "cached": cached, "cache_write": 0, "output": totals["output_tokens"],
                      "cost": cost, "source": path.name}


def claude_reviews(projects):
    """Yield (pr, run) for each Claude Code transcript made in a book-tracker review checkout."""
    for directory in sorted(projects.iterdir()):
        match = REVIEW_DIR.search(directory.name)
        if not match:
            continue
        for path in sorted(directory.glob("*.jsonl")):
            messages, started = {}, None
            for event in read_jsonl(path):
                message = event.get("message")
                started = started or event.get("timestamp")
                if event.get("type") == "assistant" and isinstance(message, dict) and message.get("usage"):
                    # Streamed replies repeat one message id; the last copy has the final counts.
                    messages[message.get("id")] = (message.get("model"), message["usage"])
            run = {"started": started, "model": None, "input": 0, "cached": 0, "cache_write": 0,
                   "output": 0, "cost": 0.0, "source": f"{directory.name}/{path.name}"}
            for model, usage in messages.values():
                prices = rate(model)
                creation = usage.get("cache_creation") or {}
                write_1h = creation.get("ephemeral_1h_input_tokens", 0)
                write_5m = usage.get("cache_creation_input_tokens", 0) - write_1h
                read = usage.get("cache_read_input_tokens", 0)
                fresh = usage.get("input_tokens", 0)
                run["model"] = model
                run["input"] += fresh + read + write_5m + write_1h
                run["cached"] += read
                run["cache_write"] += write_5m + write_1h
                run["output"] += usage.get("output_tokens", 0)
                run["cost"] += (fresh * prices["input"] + read * prices["cached"]
                                + write_5m * prices["input"] * CACHE_WRITE_5M
                                + write_1h * prices["input"] * CACHE_WRITE_1H
                                + usage.get("output_tokens", 0) * prices["output"]) / 1e6
            if messages:
                yield int(match[1]), run


def pull_request_issues():
    """Map each book-tracker PR to the issue it closes."""
    output = subprocess.run(
        ["gh", "pr", "list", "-R", REPOSITORY, "--state", "all", "--limit", "200",
         "--json", "number,closingIssuesReferences"],
        check=True, capture_output=True, text=True).stdout
    return {pr["number"]: refs[0]["number"]
            for pr in json.loads(output) if (refs := pr["closingIssuesReferences"])}


def crew_calls(run):
    calls = []

    def walk(node):
        if isinstance(node, dict):
            if "estimated_usd" in node:
                calls.append(node)
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(json.loads((run / "review.json").read_text()))
    return calls


def tokens(value):
    return f"{value:,}"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--codex-sessions", type=Path, default=Path.home() / ".codex/sessions")
    parser.add_argument("--claude-projects", type=Path, default=Path.home() / ".claude/projects")
    parser.add_argument("--crew-run", type=Path, help="crew.py run directory of the Define run")
    args = parser.parse_args()

    implementation = defaultdict(list)
    for issue, run in codex_runs(args.codex_sessions):
        implementation[issue].append(run)
    issue_of = pull_request_issues()
    review = defaultdict(list)
    for pr, run in claude_reviews(args.claude_projects):
        review[issue_of.get(pr, pr)].append(run)

    print("# H1 agent usage, recovered from session logs\n")
    print("Generated by `scripts/h1_usage.py`. eh recorded no usage for these runs, so the counts")
    print("come from the agents' own session logs. Costs use list API rates (see the script);")
    print("input includes cached input and cache writes.\n")
    print("## Per issue\n")
    print("| Issue | Implementer runs | Implementer tokens (input / cached / output) | Implementer USD "
          "| Review runs | Review tokens (input / cached / output) | Review USD | Total USD |")
    print("|---|---|---|---|---|---|---|---|")
    totals = defaultdict(float)
    for issue in sorted(set(implementation) | set(review)):
        cells = [f"#{issue}"]
        for runs, key in ((implementation[issue], "implementer"), (review[issue], "review")):
            cost = sum(run["cost"] for run in runs)
            totals[key] += cost
            cells += [str(len(runs)),
                      " / ".join(tokens(sum(run[field] for run in runs))
                                 for field in ("input", "cached", "output")),
                      f"{cost:.2f}"]
        cells.append(f"{sum(run['cost'] for run in implementation[issue] + review[issue]):.2f}")
        print("| " + " | ".join(cells) + " |")
    build = totals["implementer"] + totals["review"]
    print(f"| **Build** | | | **{totals['implementer']:.2f}** | | | **{totals['review']:.2f}** "
          f"| **{build:.2f}** |\n")

    if args.crew_run:
        calls = crew_calls(args.crew_run)
        define = sum(call["estimated_usd"] or 0 for call in calls)
        models = sorted({call.get("reported_model") or call.get("model") for call in calls})
        print("## Define\n")
        print(f"crew.py run `{args.crew_run.name}`: {len(calls)} model calls ({', '.join(models)}), "
              f"estimated {define:.2f} USD by crew.py from its own rates.\n")
        print(f"**Define and Build together: {define + build:.2f} USD.**\n")

    used = {run["model"] for runs in (*implementation.values(), *review.values()) for run in runs}
    for model in sorted(used & PROVISIONAL.keys()):
        print(f"**Provisional rate:** {model} has no confirmed price, so its runs are priced at "
              f"{PROVISIONAL[model]} rates. Replace them when the price is known.\n")

    print("## Runs\n")
    print("| Issue | Agent | Started (UTC) | Model | Input | Cached | Output | USD | Source |")
    print("|---|---|---|---|---|---|---|---|---|")
    for agent, runs_by_issue in (("Codex", implementation), ("Claude review", review)):
        for issue in sorted(runs_by_issue):
            for run in runs_by_issue[issue]:
                print(f"| #{issue} | {agent} | {run['started']} | {run['model']} | "
                      f"{tokens(run['input'])} | {tokens(run['cached'])} | {tokens(run['output'])} | "
                      f"{run['cost']:.2f} | `{run['source']}` |")


if __name__ == "__main__":
    main()
