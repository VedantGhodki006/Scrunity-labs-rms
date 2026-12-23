import "./setup";
import { closeDb, getDb } from "../src/db";
import { hasData, insertSampleData } from "./sample-data";
import { main } from "./terminal";

void main(async () => {
  await getDb().transaction(async (tx) => {
    if (await hasData(tx)) {
      throw new Error("This database already has data, so nothing was added.");
    }
    await insertSampleData(tx);
  });
  console.log("Sample data added.");
}, closeDb);
