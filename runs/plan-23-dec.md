# Written on 23 Dec 2026, before either run
A. gemma4:e2b, the 36 frozen final trips, none/gate/think/think-gate, unchanged agent.mjs. Question: do the stale items and both repairs carry over to a second model? Reported whatever the result.
B. qwen3.5:4b, the same trips, thinking off, old vs new description of get_country_power, with and without the finish check, shuffled together. Primary: conversations with at least one rejected lookup. Secondary: lists right. One attempt at the wording, no tuning.

# Written on 23 Dec 2026, after A and B, before C
Found in A and B: all 4 conversations that ended with a forgotten item, a finish check and no warning had a rejected lookup (a city name) as the last lookup. Version 1 only reacts to lookups that succeed.
C. gemma4:e2b, thinking on, 36 new conversations whose places are named by city only (frozen-v2.sha256), 2 seeds: think-gate (version 1), think-gate2 (version 2), country-think-gate2 (version 2 + clearer lookup tool). Primary: conversations that end with a forgotten item and no warning. Secondary: lists right. Reported whatever the result.
