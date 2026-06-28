import "dotenv/config";
import buildApp from "./app";

async function start() {
  const app = await buildApp();
  await app.listen({ port: 3000, host: "0.0.0.0" });
}

start();
