// Prints a city decaying day by day. Usage: npm run watch-city -- <seed>
import { createCity, PLACES } from "../src/sim/city.ts";
import { LAST_DAY, passDay } from "../src/sim/day.ts";

const seed = Number(process.argv[2] ?? 7);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");

const city = createCity(seed);
console.log(`Seed ${seed}. True wear: 0 is perfect, 100 is certain failure.\n`);
console.log("Day" + PLACES.map((place) => place.name.padStart(15)).join(""));
const print = () =>
  console.log(
    String(city.day).padStart(3) +
      city.places.map((place) => place.trueWear.toFixed(0).padStart(15)).join(""),
  );

print();
while (city.day < LAST_DAY) {
  passDay(city);
  print();
}
