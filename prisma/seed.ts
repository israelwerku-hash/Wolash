import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { DEFAULT_READINGS, DEFAULT_SHOP_ITEMS } from "../src/lib/seed-defaults";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Missing DIRECT_URL or DATABASE_URL environment variable for seeding.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const reading of DEFAULT_READINGS) {
    await prisma.dailyReading.upsert({
      where: { dayNumber: reading.dayNumber },
      update: reading,
      create: reading,
    });
  }

  for (const item of DEFAULT_SHOP_ITEMS) {
    await prisma.shopItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  console.log("Seeded 7 WEB daily readings and 8 shop items (including 2 Pro items).");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
