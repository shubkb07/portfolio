import { setup, pool } from "../lib/store.mjs";
import { ensureBucket } from "../lib/storage.mjs";
try {
  await setup();
  for (let attempt = 0; ; attempt++) {
    try {
      await ensureBucket();
      break;
    } catch (e) {
      if (attempt >= 30) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
} finally {
  await pool.end();
}
