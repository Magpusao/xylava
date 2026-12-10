import { createApp } from "./app.js";

const { app, config, close } = createApp();

const server = app.listen(config.port, () => {
  console.log(`Xylava API gateway listening on http://localhost:${config.port}`);
  console.log(`Disease mode: ${config.diseaseModelMode} | Pl@ntNet key configured: ${Boolean(config.plantnetApiKey)}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(() => {
    close();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
