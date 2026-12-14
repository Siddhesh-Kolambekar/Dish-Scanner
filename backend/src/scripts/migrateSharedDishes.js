import firebaseDB from "../config/firebase.js";

const dishesRef = firebaseDB.ref("Dishes");
const userSharedDishesRef = firebaseDB.ref("UserSharedDishes");

const BATCH_SIZE = 400;

const migrateSharedDishes = async () => {
  try {
    console.log("Starting shared dishes migration...");

    const snapshot = await dishesRef.once("value");

    if (!snapshot.exists()) {
      console.log("No dishes found. Migration completed.");
      return;
    }

    const dishes = snapshot.val();
    const updates = {};

    let migratedEntries = 0;

    for (const [dishId, dish] of Object.entries(dishes)) {
      if (!dish || !Array.isArray(dish.sharedWith)) {
        continue;
      }

      for (const userId of new Set(dish.sharedWith)) {
        if (
          typeof userId !== "string" ||
          !userId.trim() ||
          /[.#$\[\]/]/.test(userId)
        ) {
          continue;
        }

        updates[`${userId}/${dishId}`] = true;
        migratedEntries++;
      }
    }

    const entries = Object.entries(updates);

    if (entries.length === 0) {
      console.log("No existing shared dishes require migration.");
      return;
    }

    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const batch = Object.fromEntries(entries.slice(i, i + BATCH_SIZE));

      await userSharedDishesRef.update(batch);

      console.log(
        `Migrated ${Math.min(i + BATCH_SIZE, entries.length)} of ${entries.length} entries`,
      );
    }

    console.log("Shared dishes migration completed successfully.");
    console.log(`Total index entries processed: ${migratedEntries}`);
  } catch (error) {
    console.error("Shared dishes migration failed:", error);
    process.exitCode = 1;
  }
};

await migrateSharedDishes();
