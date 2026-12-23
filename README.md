# Packing agent, traced with Sentry

A small tool-calling agent on a local model. It keeps a packing list of electrical devices, and it tends to forget the old items when the trip changes halfway through. This is the code and the recorded runs behind [My Agent's Fastest Runs Were the Broken Ones](https://dev.to/ysck5102hue/my-agents-fastest-runs-were-the-broken-ones-1oi5), an entry for the Sentry Agent Tracing Challenge.

![finish_check stops a turn that left two items unchecked](images/3-finish-check-caught-it.png)

## Check the numbers without a GPU or a Sentry account

Every conversation is stored in `runs/`, with each model call, tool call and grade. You need Node 22 or later.

```
node arms.mjs runs/1-qwen-final.jsonl     # right / stale / tokens / seconds per setting
node perm.mjs runs/1-qwen-final.jsonl     # paired sign test between settings
node perf.mjs runs/1-qwen-final.jsonl     # where the time and tokens go, cost per right list
node show.mjs runs/1-qwen-final.jsonl f08-in_passing   # read one trip as a transcript
```

| File in `runs/` | What it is |
| --- | --- |
| `1-qwen-final.jsonl` | first experiment, Qwen 3.5 4B, four settings |
| `2-gemma-final.jsonl` | the same trips on Gemma 4 E2B |
| `3-qwen-lookup-tool.jsonl` | old and new description of the lookup tool, Qwen, thinking off |
| `4-gemma-check-v2.jsonl` | finish check version 1 and 2 on the city-named trips, Gemma, thinking on. Use `node check2.mjs` for this one |
| `plan-23-dec.md` | what the last three runs were meant to test, written before each run |

## Run it yourself

You need [Ollama](https://ollama.com/) and a GPU with about 8 GB.

```
npm ci --ignore-scripts
node --test
OLLAMA_HOST=127.0.0.1:11500 OLLAMA_NUM_PARALLEL=4 ollama serve
OLLAMA_HOST=127.0.0.1:11500 ollama pull qwen3.5:4b    # or gemma4:e2b
ARMS=none,gate,think,think-gate node run.mjs qwen3.5:4b 1 all final 4
```

To send the traces to Sentry, copy `sentry.env.example` to `sentry.env`, put your DSN in it, and run:

```
SENTRY=1 ARMS=none,gate,think,think-gate node --env-file=sentry.env run.mjs qwen3.5:4b 1 all final 4
```

The lines above are for a Unix shell or Git Bash. One live conversation, printed as it happens: `node demo.mjs think-gate f08-in_passing`. Local models are not fully deterministic when requests run in parallel, so your counts will differ a little.

## Where things are

| File | What it does |
| --- | --- |
| `agent.mjs` | the loop, the tools, and the finish check (`stale`, `openItems`, `tick`, `MAX_GATES`) |
| `trace.mjs` | all the Sentry code: one trace per message, one conversation per trip, failed status when old items are left |
| `tools-country.mjs` | the clearer lookup tool |
| `world.mjs`, `grade.mjs` | plug and voltage rules, and grading in plain code |
| `phrasing.mjs` | the practice trips and the 24 frozen trips, each in three wordings |
| `v1/` | the agent and the trips as they were in the first three experiments, with the hashes taken before the first one |
| `frozen-v2.sha256` | hashes of version 2 and the city-named trips, taken before the last experiment |

Settings: `none` thinking off, `gate` thinking off + finish check, `think` thinking on, `think-gate` thinking on + finish check. A `2` at the end means version 2 of the check. `country-` in front means the clearer lookup tool. `country-think-gate2` is the one to use.

## Data and credits

Plug types and voltages come from [`fluids`](https://github.com/CalebBell/fluids) by Caleb Bell (MIT, see `data/LICENSE-fluids.txt`) and [Wikidata](https://www.wikidata.org/) (CC0). Only countries where both agree are used. **This is a demo, not travel or electrical safety advice.**

Built with Claude Code.
