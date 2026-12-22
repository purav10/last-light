# Last Light: plan

*Working title. Repo: `exergy-beta`. Status: building milestone 1.*

> **You can't save the city. You can only choose what breaks last.**

## 1. The game in one paragraph

You are the mayor of Aethon for its last 30 days. Five places keep it alive, and each has a manager. You never repair anything yourself: you set what managers are paid for, and they decide what to do. Pay for good reports and they start hiding damage. The dashboard stays green while the building rots. A run takes about five minutes. At the end you see what they told you beside what was true.

## 2. What the player does

1. **Landing page.** Sees the city running and one button: *Take office*.
2. **Day 0, paused.** Reads today's forecast (storm day, council mood, who the managers are) and sets three controls for free.
3. **Days 1-30.** Watches. Can pause, change speed, click a building, or change the controls. Changes after day 0 cost money.
4. **Notices something is off.** The dashboard says a building is fine, but it is on fire. *The dashboard can lie; the city never does.*
5. **The end.** Score, then the reveal: a slider between "what they told you" and "what was true".
6. **After.** Adds a nickname, sees today's leaderboard, plays again. Everyone gets the same city each day.

### The three controls (0 to 5)

| Control | Why you'd want it | How it backfires |
|---|---|---|
| **Repair pay** | Managers fix things | Too high, and they bill for pointless repairs |
| **Report bonus** | Green reports bring council funding | Hiding damage pays better than fixing it |
| **Audits** | Expose hidden damage | Cost money, and the truth cuts your funding |

### Score

**Lights kept on:** one point per place working per day. Maximum 5 x 30 = 150. A place without its windmill or watermill doesn't count.

## 3. The world

| Place | District | Needs |
|---|---|---|
| Windmill | The Vault | nothing |
| Watermill | The Drift | windmill |
| Market | The Mesh | windmill |
| Infirmary | The Archive | windmill, watermill |
| Homes | The Fringe | windmill, watermill |

**Managers**, from Exergy's archetypes: the *Keeper* likes fixing things, the *Operator* follows the money, and the *Survivor* fears being caught.

### Rules for one day

1. Council pays you according to **reported** wear, not true wear.
2. Every place wears down, a little faster each day.
3. Each manager picks one: repair, hide, or do nothing.
4. A repair costs money and leaves some wear somewhere else. *(Exergy's law: order here costs disorder elsewhere.)*
5. Audits may reveal a place's true wear.
6. Badly worn places may fail and go dark for a few days. Places that depend on them take damage, and more if the failure had been hidden.
7. Count the lights.

### Kept from Exergy, and cut

- **Kept:** Aethon and its districts, unstoppable decay, the hidden gap between facade and truth, cascades, an ending that reflects on what you did.
- **Cut for the beta:** playing as one person, rebirth, trust, collectives, legacy, archetype drift. Too many systems to balance at once.

## 4. What a throwaway model showed

Bots played simplified versions of these rules with every fixed setting of the controls (216).

- **The first rules were broken.** A little repair pay gave a near-perfect score every day.
- **After making money scarce and decay accelerate,** the best fixed setting averaged roughly 107-134 of 150 across eight rule sets. No setting won every day; the most common winner took 20-54% of days.
- **The lie works.** With heavy report bonuses, day 10 showed 18-48 reported wear against 61-74 true wear.

**Not solved yet:**

1. Changing the controls mid-run barely helped (about 4% better at most, usually nothing). Players must have a reason to react.
2. Audits were rarely worth buying.
3. Heavy hiding never scored better early on, so it isn't tempting enough.

These are milestone 1's job. The model is not game code.

## 5. How it's built

```
Browser                                 Server
  UI  <- reads -  simulation             POST run -> check -> replay -> store score
   \- control changes ->/                              (same simulation code)
```

**The simulation** is a plain TypeScript module with no UI, clock, network, or `Math.random`. Same seed + same control changes = same result, always. Both sides import it. Use basic arithmetic only, since functions like `Math.exp` can differ between engines.

**The browser** runs the whole game, so play is instant and works without the server.

**The backend** does four jobs:

1. **Daily city:** the seed comes from the UTC date.
2. **Verify scores:** the browser sends only the control changes. The server replays the run and works out the score itself, so a made-up score can't be submitted.
3. **Store runs** in Postgres.
4. **Leaderboard:** top runs, how your score compares, and what broke first for most players.

*Known limit:* the seed is public, so someone could search for a strong run with a bot. Replay proves a score is real, not that a human found it.

### API

| Endpoint | Sends | Returns |
|---|---|---|
| `POST /api/runs` | `date`, `simVersion`, `nickname`, `playerId`, `changes: [{day, repair, report, audit}]` | score, rank |
| `GET /api/board?date=` | | top runs, score histogram, first failures |

Reject: unknown versions, dates other than today or yesterday, out-of-order changes, values outside 0-5. Limit submissions per player.

### Table `runs`

`id`, `day`, `sim_version`, `player_id`, `nickname`, `changes` (json), `score`, `first_failure`, `created_at`

Any change to the rules bumps `sim_version`, so old and new scores never share a board.

### Stack

Next.js + TypeScript, Three.js (through React Three Fiber) for the city, Postgres on Supabase, Vercel, Vitest.

**Animation:** the simulation decides *what* happened each day and returns it as events. The city view decides *how it looks*: managers hammering, false banners going up, fires growing, the windmill stopping. Animations never change the simulation, so scores stay repeatable.

## 6. The interface

Goal Diggers is the reference for layout and polish, not for code or art. Its repo has no overall licence, so we write our own.

- **City in the centre:** isometric, five buildings, visible lines for power and water.
- **Left:** the three controls.
- **Right:** a feed of what managers *claim* they did, plus money and score.
- **Bottom:** a 30-day timeline with pause and speed.
- **Our own look:** a chunky medieval village built from KayKit's free CC0 models. The sun sinks a little every day, so day 30 is literally the last light.
- **Signature moment:** the told-versus-true slider at the end.

## 7. Milestones

| # | Build | Done when |
|---|---|---|
| 1 | Simulation + bots, text only | Same input always gives the same result. No fixed setting is best on more than 40% of days. Reacting beats the best fixed setting by 10%. Audits appear in winning runs. |
| 2 | Playable page with plain boxes | Three people finish a run and can explain why their city failed |
| 3 | The real city, dusk look, reveal | Someone spots a lying dashboard just by watching the city |
| 4 | Backend and leaderboard | Browser and server scores match on 1,000 random runs; fake scores are rejected |
| 5 | Landing page, phone layout, launch | A stranger can start playing without help |

Milestone 1 comes first on purpose. If the rules aren't interesting as text, art won't fix them.

## 8. Decisions

1. **You play the mayor**, not one citizen. The human side of Exergy lives in the managers, who have names and temperaments.
2. **TypeScript everywhere:** simulation, interface, and backend. One copy of the rules runs in both browser and server.
3. **Small steps:** one idea per commit, explained before moving on.

Still open: the title.
