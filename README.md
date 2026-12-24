# Last Light

A browser game about incentives: **you get what you pay for, not what you want.**

**[Play it](https://last-light-lac.vercel.app/play)** · [Read the rules](https://last-light-lac.vercel.app)

![The village on day 1, with five places, their managers and the pay controls](docs/game.jpg)

## The game

You are the mayor of a village for its last 30 days. Five places keep it alive, and each one has a manager. You decide what managers are paid for, and they do whatever pays them best.

That goes wrong quickly:

- Pay for repairs, and someone may break a healthy place to mend it.
- Pay for good reports, and they paint over the cracks.
- Fine breakdowns, and nobody touches a lost cause.
- Pay everyone a shared bonus, and they wait for somebody else to do the work.

Reports can lie, so each day you visit one place to see the truth. Every working place earns a point a day, and 120 out of 150 saves the village. A graph shows whether you are ahead or behind, and the ending names the day that decided it.

Everyone gets the same village each day, so you can compare scores with friends. A run takes about five minutes.

![The mayor and the three kinds of manager](docs/people.jpg)

## Is it fair?

- **No dice during play.** Luck only decides the starting village and when its storms come. In the same village, the same choices always give the same result.
- **Every number is published**, and the rules page reads them from the same constants the game uses.
- **It is tested with bots** that see only what a player sees. Over 60 villages:

| Way of playing | Average score |
|---|---|
| Random clicking | 85 |
| Best fixed pay, no visits | 80 |
| Best fixed pay, with visits | 121 |
| Thinking 1 day ahead | 120 |
| Thinking 2 days ahead | 128 |
| Thinking 3 days ahead | 129 |

Run `npm run balance` to repeat this.

## How it works

```
src/sim     the rules: plain TypeScript, no graphics, fully repeatable
src/city    the 3D village: shows what the rules decided
src/game    the controls, reports and ending
src/guide   the rules page
```

The rules know nothing about the graphics, so tests and bots can play whole games in a moment.

Some problems that were interesting to solve:

- **Managers that find loopholes.** Nothing tells them when to cheat. Each manager adds up what every choice, honest or not, is worth in coins and takes the best one.
- **Villagers that shook when they met.** Both kept changing which way to step aside. Now they look ahead, pass on the right and stick to a side. A test watches the whole village for two minutes to keep it that way. See [`motion.ts`](src/city/motion.ts).
- **A page with four 3D scenes that still scrolls smoothly.** Scenes are built one at a time before you reach them, and only the largest one on screen moves. See [`stage.ts`](src/guide/stage.ts).
- **Characters that slid out of place while scrolling.** The library remembered an old position for the canvas until scrolling stopped, which put them up to 360 pixels off. Now the panel and the canvas are measured together on every frame. See [`CastScene.tsx`](src/guide/CastScene.tsx).

Built with TypeScript, Next.js, React, Three.js (React Three Fiber) and Vitest.

## Run it

Needs Node 24 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Run the 84 tests with `npm test`.

## Credits

3D models by [Quaternius](https://quaternius.itch.io), [Kay Lousberg](https://github.com/KayKit-Game-Assets), [eugeen](https://sketchfab.com/eugeen), [JoshyClintoon](https://sketchfab.com/JoshyClintoon), [TooManyDemons](https://sketchfab.com/toomanydemons), [laico2194](https://sketchfab.com/laico2194), [PedroRosario](https://sketchfab.com/PedroRosario), [Waveforce Studio](https://sketchfab.com/minhducpham1106cg), [Vu.](https://sketchfab.com/vukhiemton1201), [BartekHere](https://sketchfab.com/BartekHere), [atomizr](https://sketchfab.com/atomizr) and [Lucas DM](https://sketchfab.com/lucasdmok). Licences and changes are in [CREDITS.md](public/models/CREDITS.md).

