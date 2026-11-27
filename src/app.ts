import express from "express";

const app = express();

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/webhook/boxapi", (_req, res) => {
  console.log("BoxAPI webhook request received.");
  res.sendStatus(200);
});

export default app;