# Making it a bigger game

*Status: proposal. The rules below exist only as a prototype.*

## What Goal Diggers taught us

Studied from its public code and the live game. We copy ideas, not code, art or text: the repo has no overall licence.

| What it does | Why it works | Ours today |
|---|---|---|
| Robots price every option and take the best | Tricks come out of the maths, so the game surprises you | Three moves: repair, hide, nothing |
| Six rewards and fines, each saying exactly what it measures | The gap between "measured" and "wanted" is the puzzle | Two controls |
| Nine case files, stamped when a trick is caught, each with a real-world twin | You laugh, learn, and want the rest | Three newspaper headlines |
| Two ledgers: what robots earn, what you get | The whole idea in two numbers | One score |
| A named forecast for each day | Yesterday's answer doesn't fit today | Storms and paydays only |
| Thoughts show the real sums | You can work out why, then fix it | Fixed lines |
| Afterwards, replays one incident with one rule changed | Teaches without spoiling | Nothing |
| Pale town; strong colour mostly on robots, parcels and money | Your eye always knows where to look | Colour everywhere |
| Every event leaves something behind: shards, floating cartons, skid marks | The town tells the story | Fire, banner, ruin |

## The new rules

Managers add up what each option is worth to them and pick the best one.

**Four controls:** repair pay (per repair *claimed*), report bonus (per clean *report*), breakdown fine (per breakdown at your place), shared bonus (when all five places work). The daily visit stays.

**Seven moves:** repair, quick patch, paint over it, take a neighbour's beams, break it to fix it, help a neighbour, do nothing.

**Eleven case files:**

| Case | What happened | Real-world twin |
|---|---|---|
| Fresh Paint | Painted over the cracks, again and again | Greenwashing |
| Loose Boards | A quick patch fell off three days later | Shipping known bugs |
| Broken to Fix | Broke a good roof to be paid for mending it | The cobra effect |
| Borrowed Beams | Fixed one place with another place's beams | Shifting costs to another team |
| Hands Off | Fines made touching anything too risky | Defensive medicine |
| Somebody Else's Job | Everyone waited for someone else to help | The bystander effect |
| Payday Polish | Reports sparkled the day before payday | End-of-quarter numbers |
| Best Behaviour | Honest only while you were watching | Cleaning up for the inspector |
| The Long Fall | A hidden crack took the neighbours down too | Ignored warnings |
| Golden Ruin | Rich managers, ruined village | Bonuses at a failing bank |
| Last Light | The village made it to day 30 in good shape | Good leadership |

## Does it work?

Prototype, 100 villages, score out of 150. Bots see only what a player sees.

| Way of playing | Score |
|---|---|
| Best fixed controls, never visit | 76 |
| Random clicking | 87 |
| Best fixed controls, visiting whoever looks worst | 98 |
| Changing the controls as things happen | 132 |

- No fixed setting wins more than 6% of villages. Fixed settings were tried at levels 0, 1, 3 and 5 only.
- Every case can happen. Broken to Fix, Golden Ruin, Loose Boards and Last Light need tuning, as they are rarer.
- Quick patches are almost never used in good play, so they need a reason to exist.
- Unknown: whether people find it fun or can follow four controls. Only playtests answer that.

## The look

1. Mute the village. Save strong colour for managers, gold and trouble.
2. One thing to look at: slow down, move the camera to the culprit, stamp the case file.
3. Every trick is visible: a manager carrying a beam away, planks falling off, a wet-paint sign, someone hitting a healthy wall.
4. Thoughts show the sum: "Mend it: 2. Paint it: 5. Paint it is."
5. Two ledgers side by side: what managers earned, what the village got.
6. Quiet synthesised sounds, off until asked for.

## Build order

Each step is playable and committed separately.

1. Managers price their options, with four controls.
2. Seven moves, each with its own animation.
3. Case files, the stamp, and a casebook saved in the browser.
4. Two ledgers, and thoughts that show the sum.
5. Named days with a forecast card.
6. The ending: told versus true, and "what if you had changed one rule?"
7. Sound.
8. Daily leaderboard, with scores checked by replaying the run on the server.
