import "dotenv/config";
import express from "express";
import { prisma } from "./lib/prisma.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);

app.use(express.json());

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
