import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import client from "@prisma/client";
import { databaseConfig } from "./config.js";

export const connectDatabase = (env = process.env) => new client.PrismaClient({
  adapter: new PrismaPg(databaseConfig(env).options),
});
