import "dotenv/config";
import cron from "node-cron";
import buildApp from "./app";
import { runEnrichUsersJob } from "./jobs/enrich_users.job";

async function start() {
  const app = await buildApp(true);

  // every 5 minutes
  cron.schedule("*/1 * * * *", async () => {
    app.log.info("Running enrichUsers job");
    await runEnrichUsersJob(app);
  });

  //   // every hour
  //   cron.schedule('0 * * * *', async () => {
  //     app.log.info('Running cleanup job')
  //     await runCleanupJob(app)
  //   })
}

start();
