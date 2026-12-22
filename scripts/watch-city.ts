import { createCity, PLACES } from "../src/sim/city.ts";
import { LAST_DAY, passDay } from "../src/sim/day.ts";
import type { CityEvent } from "../src/sim/events.ts";
import { findPlace, isWorking } from "../src/sim/failure.ts";

const seed = Number(process.argv[2] ?? 7);
const [repairPay = 0, reportBonus = 0, breakdownFine = 0, sharedBonus = 0] = process.argv.slice(3).map(Number);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
if (![repairPay, reportBonus, breakdownFine, sharedBonus].every((level) => [0, 1, 2, 3, 4, 5].includes(level))) {
  throw new Error("Controls must be 0 to 5");
}

const MARKS: Partial<Record<CityEvent["type"], string>> = {
  repair: "m", patch: "q", paint: "p", steal: "s", sabotage: "x", help: "h", refused: "!",
};

const city = createCity(seed);
city.controls = { repairPay, reportBonus, breakdownFine, sharedBonus };
const managers = city.places.map(({ manager }) => manager.padStart(15)).join("");

console.log(`Seed ${seed}, repair pay ${repairPay}, report bonus ${reportBonus}, fine ${breakdownFine}, shared bonus ${sharedBonus}`);
console.log("Each cell: what the manager did, reported/true wear, status");
console.log("● working   ✕ broken   ○ stopped, missing the windmill or watermill\nm mended   q quick patch   p painted   s stole beams   x broke it   h helped   ! too scared\n");
console.log("Day" + PLACES.map(({ name }) => name.padStart(15)).join("") + "  Money  Score");
console.log("   " + managers);

while (city.day < LAST_DAY) {
  const events = passDay(city);
  const cells = PLACES.map(({ id }) => {
    const { darkDays, reportedWear, trueWear } = findPlace(city, id);
    const status = isWorking(city, id) ? "●" : darkDays > 0 ? "✕" : "○";
    const marks = events.map(({ type, place }) => (place === id ? (MARKS[type] ?? "") : "")).join("");
    return `${marks} ${reportedWear.toFixed(0)}/${trueWear.toFixed(0)} ${status}`.padStart(15);
  });
  const totals = city.money.toFixed(0).padStart(7) + String(city.score).padStart(7);
  console.log(String(city.day).padStart(3) + cells.join("") + totals);
}
