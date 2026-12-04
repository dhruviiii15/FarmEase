import 'dotenv/config';
import mongoose from 'mongoose';
import { runDemoSeed } from './demoSeed.ts';

async function main(): Promise<void> {
  const summary = await runDemoSeed({ manualCli: true });

  if (summary.skipped) {
    console.warn(`[FarmEase Seed] ${summary.reason}`);
  } else {
    console.log('[FarmEase Seed] Completed idempotent seed:', summary.inserted);
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

main().catch(async (err) => {
  console.error('[FarmEase Seed] Error:', err);
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  process.exit(1);
});
