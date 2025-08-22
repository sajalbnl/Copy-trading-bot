import { initializeSubscriptions } from "./chunks/subscriptions";
import { initializeTelegramSubscriptions } from "./chunks/telegramSubscriptions";
import { initializeUsers } from "./chunks/users";
import { initializeWatcherPositions } from "./chunks/watcherPositions";

export async function seed() {
  await initializeUsers();
  await initializeSubscriptions();
  await initializeWatcherPositions();
  await initializeTelegramSubscriptions();
  console.log("Seeding complete");
}
