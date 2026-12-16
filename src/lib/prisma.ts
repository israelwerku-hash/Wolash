import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Copy .env.example to .env and add your Supabase Postgres connection string."
    );
  }
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = createPrismaClient();
    }
    let value = Reflect.get(globalForPrisma.prisma, prop);
    // Recreate cached client in dev if Prisma schema was regenerated while server stayed running
    if (
      value === undefined &&
      process.env.NODE_ENV !== "production" &&
      typeof prop === "string" &&
      !prop.startsWith("$")
    ) {
      globalForPrisma.prisma = createPrismaClient();
      value = Reflect.get(globalForPrisma.prisma, prop);
    }
    return typeof value === "function" ? value.bind(globalForPrisma.prisma) : value;
  },
});
