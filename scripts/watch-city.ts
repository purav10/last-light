import { createCity, PLACES } from "../src/sim/city.ts";
import { LAST_DAY, passDay } from "../src/sim/day.ts";
import { findPlace, isWorking } from "../src/sim/failure.ts";

const seed = Number(process.argv[2] ?? 7);
const repairPay = Number(process.argv[3] ?? 0);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
if (![0, 1, 2, 3, 4, 5].includes(repairPay)) throw new Error("Repair pay must be 0 to 5");

const city = createCity(seed);
city.controls.repairPay = repairPay;
const managers = city.places.map(({ manager }) => manager.padStart(15)).join("");

console.log(`Seed ${seed}, repair pay ${repairPay}`);
console.log("● working   ✕ broken   ○ stopped, missing power or water   r repaired today\n");
console.log("Day" + PLACES.map(({ name }) => name.padStart(15)).join("") + "  Money  Score");
console.log("   " + managers);

while (city.day < LAST_DAY) {
  const events = passDay(city);
  const cells = PLACES.map(({ id }) => {
    const { darkDays, trueWear } = findPlace(city, id);
    const status = isWorking(city, id) ? "●" : darkDays > 0 ? "✕" : "○";
    const repaired = events.some((event) => event.type === "repaired" && event.place === id);
    return `${repaired ? "r " : ""}${trueWear.toFixed(0)} ${status}`.padStart(15);
  });
  const totals = city.money.toFixed(0).padStart(7) + String(city.score).padStart(7);
  console.log(String(city.day).padStart(3) + cells.join("") + totals);
}
