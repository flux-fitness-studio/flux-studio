import { cacheLife } from "next/cache";

export async function getCurrentYear() {
  "use cache";
  cacheLife("days"); // checked again about once a day
  return new Date().getFullYear();
}
