import Link from "next/link";
import { RuleNumbers } from "../game/RuleNumbers.tsx";
import { PLACES } from "../sim/city.ts";
import { GOAL, LAST_DAY } from "../sim/day.ts";
import { DARK_DAYS } from "../sim/failure.ts";
import { PAYDAY_EVERY } from "../sim/managers.ts";
import { dailyWear } from "../sim/moves.ts";
import { STORM_WEAR } from "../sim/storms.ts";
import { Cast } from "./Cast.tsx";
import { Dominoes } from "./Dominoes.tsx";
import { Knight } from "./Knight.tsx";
import { Lab } from "./Lab.tsx";
import { Month } from "./Month.tsx";
import { HeroScene } from "./Scene.tsx";
import "./guide.css";

const Play = ({ children }: { children: string }) => <Link className="primary" href="/play">{children}</Link>;

export function GuidePage() {
  return (
    <main className="guide">
      <section className="hero">
        <HeroScene />
        <div className="title">
          <h1>Last Light</h1>
          <p className="pitch">Five places keep this village alive. The people who run them will tell you everything is fine.</p>
          <p>They do whatever pays them best. You decide what pays.</p>
          <div className="ways"><Play>Play</Play><a className="link" href="#village">How it works</a></div>
        </div>
      </section>

      <nav className="bar" aria-label="On this page">
        <a href="#village">Village</a><a href="#people">People</a><a href="#pay">Pay</a><a href="#month">Month</a><a href="#numbers">Numbers</a>
        <Play>Play</Play>
      </nav>

      <section id="village">
        <header className="lead">
          <h2>Keep five places working for {LAST_DAY} days</h2>
          <p>Each place that works earns a point a day. Reach <b>{GOAL} of {PLACES.length * LAST_DAY}</b> and the village is saved. But they lean on each other, so try breaking one.</p>
          <Knight mood="waits">Go on, break the windmill. See what else stops.</Knight>
        </header>
        <Dominoes />
      </section>

      <section id="people">
        <header className="lead">
          <h2>Know who you are paying</h2>
          <p>Pride and guilt are worth coins to them. Foresight is how many days ahead they fear your fine.</p>
          <Knight mood="no">Never trust a report. Go and look.</Knight>
        </header>
        <Cast />
      </section>

      <section id="pay">
        <header className="lead">
          <h2>You get what you pay for</h2>
          <p>There are no dice. A manager adds up every choice and takes the one worth most. Pick a trick to watch it, then change the pay and see what they do instead.</p>
          <Knight mood="yes">Careful. They'll do exactly what you pay for.</Knight>
        </header>
        <Lab />
      </section>

      <section id="month">
        <h2>The light goes on day {LAST_DAY}</h2>
        <Month />
        <ul>
          <li><h3>Every day</h3>Places lose {dailyWear(1)}%, and 1% more each week. At 0% a place is broken for {DARK_DAYS} days.</li>
          <li><h3>Every {PAYDAY_EVERY} days</h3>The king sends gold. He pays for good reports too, so he can be fooled like you.</li>
          <li><h3>Every week or so</h3>A storm takes {STORM_WEAR}% from one place. You see it coming two days before.</li>
        </ul>
        <Play>Become mayor</Play>
        <small>Everyone gets the same village today.</small>
      </section>

      <section id="numbers" className="numbers">
        <h2>All the numbers</h2>
        <RuleNumbers />
      </section>
    </main>
  );
}
