# Last Light: plan

*Working title. Repo: `exergy-beta`. Status: building milestone 1.*

> **You can't save the city. You can only choose what breaks last.**

## 1. The game in one paragraph

You are the mayor of Aethon for its last 30 days. Five places keep it alive, and each has a manager. You set what managers are paid for, and visit one place a day to see the truth for yourself. Pay for good reports and they start hiding damage. The dashboard stays green while the building rots. A run takes about five minutes. At the end you see what they told you beside what was true.

## 2. What the player does

1. **Landing page.** Sees the city running and one button: *Take office*.
2. **Day 0, paused.** Reads today's forecast (storms, payday) and sets two controls.
3. **Days 1-30.** Each day, picks one place to visit. Can pause, change speed, or change the controls at any time.
4. **Notices something is off.** The dashboard says a building is fine, but it is on fire. *The dashboard can lie; the city never does.*
5. **The end.** Score, then the reveal: a slider between "what they told you" and "what was true".
6. **After.** Adds a nickname, sees today's leaderboard, plays again. Everyone gets the same city each day.

### The two controls (0 to 5)

| Control | Why you'd want it | How it backfires |
|---|---|---|
| **Repair pay** | Managers fix things | People get used to it, so a raise only works for a few days |
| **Report bonus** | Green reports bring council funding | Lying becomes a habit that outlives the bonus |

### The daily visit

One place a day. It exposes any lie, repairs a little, keeps the manager honest for 3 days and breaks the lying habit. At a broken place it speeds up rebuilding. There are five places and only one of you.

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

1. Every place wears down, a little faster each day. Four storms hit during the game, each forecast two days ahead.
2. Every fifth day the king pays you according to **reported** wear, not true wear.
3. You visit the place you chose.
4. Each manager picks one: repair, hide, or do nothing.
5. A repair costs money and leaves some wear somewhere else. *(Exergy's law: order here costs disorder elsewhere.)*
6. Badly worn places may fail and go dark for a few days. Places that depend on them take damage, and more if the failure had been hidden.
7. Count the lights.

### Kept from Exergy, and cut

- **Kept:** Aethon and its districts, unstoppable decay, the hidden gap between facade and truth, cascades, an ending that reflects on what you did.
- **Cut for the beta:** playing as one person, rebirth, trust, collectives, legacy, archetype drift. Too many systems to balance at once.

## 4. Is it too easy?

The first version was: set the sliders once and watch. `npm run balance` plays the real rules with bots that see only what a player sees. Average over 200 villages, out of 150:

| Way of playing | Score |
|---|---|
| Best fixed controls, never visit | 78 |
| Random clicking | 88 |
| Best fixed controls, visit whoever *reports* worst | 104 |
| Best fixed controls, visit whoever *looks* worst | 114 |
| Watch, and time the pay and bonus | 132 |

No fixed setting wins more than 24% of villages. Timing the report bonus just before payday is worth about 4 points; leaving it on wrecks the village.

**Still unknown:** whether people find it fun. Bots can't tell us that.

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
| `POST /api/runs` | `date`, `simVersion`, `nickname`, `playerId`, `changes: [{day, repair, report, visit}]` | score, rank |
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
- **Left:** the two controls.
- **Right:** a feed of what managers *claim* they did, plus money and score.
- **Bottom:** a 30-day timeline with pause and speed.
- **Our own look:** a chunky medieval village built from KayKit's free CC0 models. The sun sinks a little every day, so day 30 is literally the last light.
- **Signature moment:** the told-versus-true slider at the end.

## 7. Milestones

| # | Build | Done when |
|---|---|---|
| 1 | Simulation + bots, text only | Same input always gives the same result. No fixed setting is best on more than 40% of days. Reacting beats the best fixed setting by 10%. Watching the village beats trusting the reports. |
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
