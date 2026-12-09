# Least-Privilege Tool Guard and Token Budget Threshold

## Overview

The previous topic ranked agent risks. This topic covers the two engineering controls the deck implements in code for those risks. The first is a tool guard that enforces an allowlist, a read-only default, a step-up scope for write actions, and a template check before an email is sent. The second is a token budget guard that flags requests whose token count is far above the normal range. Both controls are tied to the evidence signals the deck lists in its risk table: blocked tool calls and token spikes.

The guard addresses LLM06 (Excessive Agency) and LLM01 (Prompt Injection) at the tool boundary. The budget guard addresses LLM10 (Unbounded Consumption). Neither control stops an attack by itself. Each one limits what a successful attack can do and produces a record that a TI analyst can review.

## Key Concepts

**Tool guard (deck, slide 17).** The function `guarded_tool_call(tool_name, args, user_authorized_scopes)` applies four checks in order:

1. **Allowlist.** A tool not in `ALLOWED_TOOLS` raises `PermissionError`.
2. **Read-only default and step-up scope.** A tool that is not in `READ_ONLY_BY_DEFAULT` requires `'write'` in the caller's authorized scopes. Otherwise the call raises `PermissionError` with the message "write action needs step-up auth."
3. **Argument validation.** For `send_templated_email`, the `template_id` must pass `is_known_template`. Otherwise the call raises `ValueError`.
4. **Logging and execution.** `log_tool_call` records the call, and then `execute_tool` runs it.

In the deck's sets, `crm_lookup` is allowed and read-only, and `send_templated_email` is allowed but is a write action.

**Two points that a reviewer should check in the snippet:**

- Each rejection raises an exception before `log_tool_call` runs. A blocked call therefore produces no entry from that function. The deck's evidence signal for this risk is "blocked tool calls," so the blocked path needs its own log entry.
- The snippet calls `is_known_template`, `execute_tool`, and `log_tool_call`, but does not define them. The deck does not show how the scopes are authenticated, which is an input the caller supplies.

**Token budget guard (deck, slide 18).** The threshold is μ + kσ, with the deck's values μ = 800 tokens, σ = 150 tokens, and k = 3. This gives a threshold of 800 + 3 × 150 = 1,250 tokens per request. A request above the threshold returns `'FLAG: possible prompt-stuffing / cost DoS'`. The word "possible" matters. The guard produces a candidate for review, not a verdict.

The deck does not say how μ and σ were estimated, whether token counts follow a normal distribution, or how often the threshold is exceeded by legitimate requests. A normal distribution would place μ + 3σ at about the 99.87th percentile. That figure assumes normality, which the deck does not establish.

### ELI5

The tool guard is a bouncer with a list. Only named tools get in, reading is allowed freely, and changing things needs a second, stronger check. The token guard is a scale. It does not decide that a bag is dangerous. It flags any bag that is much heavier than usual so that someone looks inside.

## Worked Examples

**Tool guard trace.** Four calls to `guarded_tool_call`, using the deck's sets:

| Call | Scopes | Outcome | Stopping point |
|:-|:-|:-|:-|
| `crm_lookup` | none | Executed and logged | Read-only, so the scope check is skipped |
| `send_templated_email` | none | `PermissionError`: write action needs step-up auth | Scope check (step 2) |
| `send_templated_email` | `'write'`, template ID not in the known set | `ValueError`: unknown email template | Template check (step 3) |
| `delete_customer` | `'write'` | `PermissionError`: not on allowlist | Allowlist (step 1) |

The `delete_customer` tool is not in the deck's snippet. It is used here as a hypothetical call to show the allowlist path.

**Token guard trace** (μ = 800, σ = 150, k = 3, threshold 1,250):

- `check(950)`: 950 is not greater than 1,250, so the result is `'OK'`. The margin is 300 tokens.
- `check(5000)`: 5,000 is greater than 1,250, so the result is `'FLAG: possible prompt-stuffing / cost DoS'`.
- `check(1250)`: the comparison is strict, so 1,250 returns `'OK'`. `check(1251)` returns the flag.

**Sensitivity to k (author's arithmetic).** With k = 2, the threshold is 800 + 2 × 150 = 1,100. Requests between 1,101 and 1,250 tokens are flagged under k = 2 and passed under k = 3. Lowering k increases the number of flags and the number of legitimate requests that are reviewed. Raising k reduces the review load and allows more large requests through without a flag.

## Practice Questions

**Q1.** Trace `guarded_tool_call` for two calls: `crm_lookup` with empty scopes, and `send_templated_email` with empty scopes and a valid template ID. State the outcome of each call and the line that determines it.

> **Answer:** `crm_lookup` is in the allowlist and in `READ_ONLY_BY_DEFAULT`, so the write-scope check is skipped. It is not `send_templated_email`, so the template check is skipped. The call is logged and executed. `send_templated_email` is allowlisted but not read-only, and `'write'` is not in the empty scope set. The call raises `PermissionError` at the scope check, before the template check runs. The template ID is never evaluated for this call.

**Q2.** A token guard uses μ = 600, σ = 100, and k = 3. Compute the threshold. Which of the requests 850, 900, and 901 tokens are flagged?

> **Answer:** Threshold = 600 + 3 × 100 = 900. The check flags when the count is greater than the threshold. 850 gives `'OK'`. 900 gives `'OK'` because the comparison is strict. 901 gives the flag.

**Q3.** The deck's snippet raises an exception before logging a blocked call. Explain why this matters for the evidence signal "blocked tool calls," and describe a change that records blocked calls without changing the decision.

> **Answer:** If blocked calls are not logged, the analyst loses the signal the deck lists as evidence for prompt injection leading to tool misuse. The decision logic can stay as written if each rejection path first writes a record, for example a log call with the tool name, the reason, and the arguments, before the exception is raised. The record should be written before the exception so that a rejection is never silent. The exact logging fields are a design choice that the deck does not specify.

**Q4.** Compare thresholds at k = 2 and k = 3 with μ = 800 and σ = 150. A team proposes k = 2 to catch more prompt stuffing. Give one benefit and one cost of that choice, and state an assumption the team must check before setting k.

> **Answer:** The thresholds are 1,100 and 1,250. A benefit is that requests between 1,101 and 1,250 tokens are flagged for review. A cost is more reviews of legitimate long requests, which the guard cannot distinguish from stuffing. The team must check the actual distribution of request sizes. The normal distribution assumption, under which k = 3 corresponds to a small tail probability, is not established in the deck, so the team should measure the tail on its own traffic before choosing k.

**Q5.** Identify two limitations in the guard design shown in the deck and propose a control for each. Use only the code and the slide text as the basis.

> **Answer:** (1) The scopes are supplied by the caller and the snippet does not show how they are authenticated, so a caller that can set scopes can satisfy the write check. A control is to derive scopes from a verified session, not from the request. (2) The argument check covers only `template_id`. Recipient addresses and other arguments are not validated, so a permitted template could be sent to an unintended recipient. A control is to validate the recipient against an allowed domain or list. Both controls are proposals by the author and are not in the deck.
