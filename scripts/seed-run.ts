import { ensureSeedCars } from "../src/lib/seed-cars";

const force = process.argv.includes("--force");

ensureSeedCars(force).then(() => {
  console.log(`Seed cars ready in data/${force ? " (regenerated)" : ""}`);
});
