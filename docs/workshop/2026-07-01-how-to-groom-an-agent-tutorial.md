# How to Actually Build Software With an AI Agent (Not Just Prompt One)

**A hands-on tutorial using the APS Dashboard project as the case study.**

Audience: people who don't yet use AI for their day-to-day work — or who use it the
slow, lossy way (typing their intention into ChatGPT, asking it to "write me a better
prompt," then pasting that prompt into a coding tool and hoping).

If you can walk away from this doc and immediately do your next task differently,
it worked. If it just sounded impressive, it didn't.

---

## 1. The one-sentence thesis

> **Prompting is throwing a request over a wall. Grooming an agent is running a
> project with a very fast, very literal junior engineer who never gets tired —
> and the quality of what you get back is 90% about how you manage that engineer,
> not about the cleverness of your prompt.**

Everything below is just this one idea, applied to a real dashboard + database
migration that got built end-to-end in one working session.

---

## 2. The anti-pattern you're probably doing right now

Most people's "AI workflow" for a task looks like this:

```
Your intent → ChatGPT ("write me a good prompt for this")
           → refined prompt → Coding agent
           → some output → you eyeball it
           → back to ChatGPT to ask "why didn't this work"
           → repeat
```

This is a **two-hop relay**. Every hop loses information:

- ChatGPT doesn't know your codebase, your error messages, or what the agent
  actually did — it's guessing at a prompt in a vacuum.
- The coding agent gets a polished paragraph instead of the actual evidence
  (the real error, the real file, the real constraint).
- You're the only one who can see both sides, but you're spending your effort
  ferrying text between two AIs instead of steering the one that's actually
  touching your code.

**The fix is not "write better prompts."** The fix is: talk to the agent that's
doing the work, directly, with real evidence, in a tight loop. That's what
"grooming" means here — the same way you'd manage a capable-but-literal new
hire: clear scope, real feedback, checked work, no telephone game.

---

## 3. The loop, taught through what actually happened on this project

This project went from a written brief to a working dual-database dashboard
(Supabase + Oracle) in one session — 64 files, ~16,000 lines, seven API routes,
a full Oracle schema/procedure/seed set, and a passing smoke test comparing
both databases side by side. None of that happened from one clever prompt. It
happened from repeating this 7-step loop, over and over, on smaller pieces.

### Step 1 — Start from intent and constraints, not implementation details

The project didn't start with "write me a React dashboard." It started with a
PRD: who the users are, what decisions the dashboard needs to support, what
data exists. Only after that was there a design spec, and only after *that*
was there code.

**Why this matters:** an agent can generate code from almost anything you type.
The risk isn't "will it produce something" — it's "will it produce the *right*
thing." A vague ask gets a vague, generic result that technically runs. A
brief with real constraints (existing ERD, real business rules, a named
audience) gets something you can actually ship.

*Your day-to-day version:* before you ask for anything, write down — even
badly, even in three bullet points — what "done" looks like and what already
exists that the output has to respect. That's 80% of prompt quality right
there, and it has nothing to do with prompt phrasing.

### Step 2 — Let it plan, but *you* approve the plan before code gets written

For a task this size, the agent broke the work into an explicit task list
(interface → provider → API routes → Oracle schema → procedures → seed →
verification) *before* writing implementation code, and that list was visible
throughout — not hidden inside a single black-box response.

**Why this matters:** a plan is cheap to correct. Code that's already written
against the wrong plan is expensive to correct. If you only ever see the final
diff, you've given up your one cheap intervention point.

*Your day-to-day version:* for anything non-trivial, ask for the plan/steps
first, read it, and correct it *before* saying "go." "Skip step 3, we already
have that" costs you one sentence. Redoing a wrong final result costs you the
whole task again.

### Step 3 — Build in reviewable increments, not one giant leap

The migration to Oracle wasn't "rewrite everything to use Oracle." It was:
interface first → Supabase logic extracted behind that interface (behavior
unchanged, just moved) → a factory that picks a provider from one environment
variable → then, only after that scaffolding was solid, the actual Oracle
schema/procedures/seed/provider were added *alongside* Supabase, not instead
of it.

**Why this matters:** at every increment, the app still ran. If something
broke, there was a small, recent, obvious place to look — not a 60-file diff
with no idea which part is wrong.

*Your day-to-day version:* if a task can be split into "make it possible"
then "make it happen," split it. Don't ask for the whole thing in one shot if
you can't quickly tell which part of a big result is wrong.

### Step 4 — When something breaks, feed the agent evidence, not vibes

This is the single highest-leverage habit in this whole tutorial, so pay
attention here.

Compare these two ways of reporting a problem:

> ❌ "The dashboard is broken, some kind of key error."

> ✅
> ```
> ## Error Type
> Console Error
> ## Error Message
> Encountered two children with the same key, `EKSEKUTIF`. Keys should be
> unique so that components maintain their identity across updates...
> [full stack trace]
> ```

The second one is what actually got pasted in during this project. It let the
agent go **directly** to the exact component, trace the data back through the
API route, into the database query, and find that both the Supabase RPC *and*
the Oracle procedure were returning one row per port instead of one row per
dock type — a real root cause, fixed in both places, in one pass.

If instead the report had been "it's broken," the agent would have had to
guess, ask questions, or fix the wrong layer — burning far more of your time
than it took to paste the real error.

**Why this matters:** an agent (or a human engineer, for that matter) can only
be as precise as the evidence you give it. "It's slow" gets a shrug. A
profiler trace gets a fix. "It's broken" gets a shrug. A stack trace gets a
fix.

*Your day-to-day version:* whenever something goes wrong — an error, a wrong
number, unexpected behavior — your first instinct should be "what's the exact
evidence" (screenshot, error text, the actual vs. expected output), not "how
do I describe this feeling in words." Paste the evidence. Every time.

### Step 5 — Ask "why," and insist the fix covers *every* place the cause exists

When the corporate proxy broke Supabase's TLS connection, the fix wasn't
"retry the request." It was: find *why* (`fetch failed` from a proxy doing
TLS interception), find the actual mechanism (`node --use-system-ca`), and
then apply it everywhere it needed to apply — `dev`, `build`, *and* `start`
scripts, not just the one being tested at the time.

Same with the duplicate-key bug above: the root cause existed in **two**
independent places (Supabase RPC and Oracle procedure) because this project
deliberately keeps two databases in sync. A shallow fix would've patched one
and left the other silently broken until someone flipped the `DB_PROVIDER`
switch and got confused all over again.

**Why this matters:** the fast, satisfying fix is almost always the local one.
The correct fix is the one that addresses the mechanism, everywhere the
mechanism exists. This is a discipline *you* have to insist on — the agent
will happily stop at "the immediate error is gone" unless you push for root
cause.

*Your day-to-day version:* after any fix, ask explicitly — "does this same
problem exist anywhere else in the codebase?" It costs one sentence and
regularly catches a second landmine before it goes off.

### Step 6 — Verify with something outside the agent's own opinion of itself

An agent telling you "this should work now" is not verification. Verification
is a build that passes, a test that runs, a number you can independently
check. This project's last step before calling the Oracle migration done
wasn't "the agent said it's fine" — it was: **toggle `DB_PROVIDER` between
`supabase` and `oracle`, reload the dashboard, and confirm the numbers on
screen match.** That's a verification a human can do in thirty seconds and
trust completely, because it doesn't rely on anyone's self-assessment.

**Why this matters:** agents are frequently confident about code that doesn't
run, or that runs but produces subtly wrong output (this project hit that
exact issue with a 1000x revenue scale mismatch between ports that both
"looked" correct until compared side by side). Confidence is not evidence.

*Your day-to-day version:* for anything that matters, define the verification
*before* you start — "I'll know this worked when X" — and check X yourself.
Don't accept "should be working" as the finish line.

### Step 7 — Make it explain itself back to you, in writing

The last artifact of this project wasn't more code — it was a README with a
running debrief: what was tried, what broke, what fixed it, in order. Not
because documentation is a nice-to-have, but because **writing the explanation
is what forces both you and the agent to notice gaps in understanding.** If
the agent can't clearly explain *why* the hydration mismatch happened (server
rendered one timestamp, browser rendered a different one, React caught the
mismatch), you don't actually have a fixed bug — you have a bug that stopped
showing symptoms.

*Your day-to-day version:* ask for a short "what changed and why" after any
non-trivial task, even a few sentences. If the explanation doesn't make sense
to you, the work probably isn't actually done — you just haven't found the
gap yet.

---

## 4. Side-by-side: the relay approach vs. this approach

| | "Prompt-relay" approach | Direct grooming approach (this project) |
|---|---|---|
| Starting point | Type a vague ask into ChatGPT, ask for "a good prompt" | Write down real intent + real constraints yourself |
| Planning | None visible — one shot, hope for the best | Explicit task list, reviewed before code is written |
| Scope | Whole feature in one giant ask | Broken into small, individually-runnable steps |
| When it breaks | Describe the *feeling* ("it's broken") back to ChatGPT | Paste the *actual* error/stack trace directly to the agent |
| Fixing | Accept the first thing that makes the symptom disappear | Ask "why," and check every other place the same cause could exist |
| "Done" | The AI says it's done | You independently check a real number/behavior yourself |
| Knowledge afterwards | Only the chat log remembers what happened | A written debrief exists that anyone can read later |

Notice that **none of the right-hand column requires being a better prompt
writer.** It requires being a better *manager of the work* — which is a skill
you already have from managing real projects and real people. You're not
learning "AI" here. You're applying project management you already know to a
much faster collaborator.

---

## 5. The cheat-sheet (print this part)

Before you ask for anything:
- [ ] What does "done" look like? Write one sentence.
- [ ] What already exists that this has to respect (data, rules, other code)?

While it's working:
- [ ] Did I see a plan before code got written? Did I actually read it?
- [ ] Is this broken into pieces I can check one at a time?

When something's wrong:
- [ ] Did I paste the *actual* error/evidence, not a description of my feeling about it?
- [ ] Did I ask "why," not just "make the symptom go away"?
- [ ] Did I ask if the same root cause exists anywhere else?

Before you call it done:
- [ ] Did *I* check a real number/behavior, independent of "it says it works"?
- [ ] Can I explain, in one paragraph, what changed and why? If not, it's not done.

---

## 6. Why this is the material worth teaching

Anyone can learn to type a better sentence into a chat box. That skill has a
short shelf life — the tools change every few months. What doesn't change is
the underlying discipline: scope the intent, plan before building, work in
checkable increments, debug with evidence instead of vibes, chase root causes,
verify independently, and write down what happened.

That discipline is exactly how good engineering teams have always worked —
the only thing that's different now is the "junior engineer" on the other end
of it can move at the speed of this entire dashboard-plus-database-migration
in a single afternoon. The multiplier is real. But it only multiplies good
process. Bad process — "throw a vague ask over the wall, hope, repeat" — just
gets you *more*, faster, of the wrong thing.
