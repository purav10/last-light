import { createCity, PLACES } from "../src/sim/city.ts";
import { LAST_DAY, passDay } from "../src/sim/day.ts";
import { findPlace, isLit } from "../src/sim/failure.ts";

const seed = Number(process.argv[2] ?? 7);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");

const city = createCity(seed);
console.log(`Seed ${seed}   ● lit   ✕ broken   ○ working, but missing power or water\n`);
console.log("Day" + PLACES.map(({ name }) => name.padStart(15)).join("") + "  Score");

while (city.day < LAST_DAY) {
  passDay(city);
  const cells = PLACES.map(({ id }) => {
    const { darkDays, trueWear } = findPlace(city, id);
    const light = isLit(city, id) ? "●" : darkDays > 0 ? "✕" : "○";
    return `${trueWear.toFixed(0)} ${light}`.padStart(15);
  });
  console.log(String(city.day).padStart(3) + cells.join("") + String(city.score).padStart(7));
}
