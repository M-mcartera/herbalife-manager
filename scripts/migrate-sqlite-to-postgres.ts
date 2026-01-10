import { PrismaClient } from "@prisma/client";
import initSqlJs, { Database as SQLiteDatabase } from "sql.js";
import * as fs from "fs";
import * as path from "path";

/**
 * Migration script to migrate data from SQLite to PostgreSQL
 *
 * Usage:
 * 1. Make sure your SQLite database exists at prisma/data/dev.db
 * 2. Set DATABASE_URL_POSTGRES environment variable to your PostgreSQL connection string
 * 3. Run: npx tsx scripts/migrate-sqlite-to-postgres.ts
 */

const SQLITE_DB_PATH = path.join(process.cwd(), "prisma", "data", "dev.db");
const POSTGRES_DATABASE_URL =
  process.env.DATABASE_URL_POSTGRES || process.env.DATABASE_URL;

if (!POSTGRES_DATABASE_URL) {
  console.error("❌ ERROR: DATABASE_URL_POSTGRES or DATABASE_URL must be set");
  console.error(
    "   Example: DATABASE_URL_POSTGRES=postgresql://user:password@host:5432/dbname"
  );
  process.exit(1);
}

// TypeScript assertion: we know POSTGRES_DATABASE_URL is defined after the check above
const DATABASE_URL: string = POSTGRES_DATABASE_URL;

if (!fs.existsSync(SQLITE_DB_PATH)) {
  console.error(`❌ ERROR: SQLite database not found at ${SQLITE_DB_PATH}`);
  process.exit(1);
}

async function migrateData() {
  console.log("🔄 Starting migration from SQLite to PostgreSQL...");
  console.log(`📦 SQLite DB: ${SQLITE_DB_PATH}`);
  console.log(`📦 PostgreSQL: ${DATABASE_URL.replace(/:[^:@]+@/, ":****@")}`);
  console.log("");

  // Load SQLite database using sql.js
  console.log("📖 Loading SQLite database...");
  const SQL = await initSqlJs();
  const buffer = fs.readFileSync(SQLITE_DB_PATH);
  const sqlite = new SQL.Database(buffer);
  console.log("✅ SQLite database loaded");
  console.log("");

  // Create PostgreSQL Prisma client
  const postgres = new PrismaClient({
    datasources: {
      db: {
        url: DATABASE_URL,
      },
    },
  });

  try {
    // Test PostgreSQL connection
    console.log("🔌 Testing PostgreSQL connection...");
    await postgres.$connect();
    console.log("✅ PostgreSQL connection successful");
    console.log("");

    // Helper function to query SQLite
    const querySQLite = (sql: string): any[] => {
      const result = sqlite.exec(sql);
      if (result.length === 0) return [];
      const columns = result[0].columns;
      const values = result[0].values;
      return values.map((row: any[]) => {
        const obj: any = {};
        columns.forEach((col: string, idx: number) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    };

    // Migrate Users
    console.log("📤 Migrating Users...");
    const users = querySQLite("SELECT * FROM User");
    for (const user of users) {
      try {
        await postgres.user.upsert({
          where: { id: user.id },
          update: {
            username: user.username,
            password: user.password,
            createdAt: new Date(user.createdAt),
            updatedAt: new Date(user.updatedAt),
          },
          create: {
            id: user.id,
            username: user.username,
            password: user.password,
            createdAt: new Date(user.createdAt),
            updatedAt: new Date(user.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating user ${user.username}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${users.length} users`);
    console.log("");

    // Migrate Products
    console.log("📤 Migrating Products...");
    const products = querySQLite("SELECT * FROM Product");
    for (const product of products) {
      try {
        await postgres.product.upsert({
          where: { id: product.id },
          update: {
            name: product.name,
            description: product.description,
            quantity: product.quantity,
            unit: product.unit,
            createdAt: new Date(product.createdAt),
            updatedAt: new Date(product.updatedAt),
          },
          create: {
            id: product.id,
            name: product.name,
            description: product.description,
            quantity: product.quantity,
            unit: product.unit,
            createdAt: new Date(product.createdAt),
            updatedAt: new Date(product.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating product ${product.name}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${products.length} products`);
    console.log("");

    // Migrate MealTimes
    console.log("📤 Migrating MealTimes...");
    const mealTimes = querySQLite("SELECT * FROM MealTime");
    for (const mealTime of mealTimes) {
      try {
        await postgres.mealTime.upsert({
          where: { id: mealTime.id },
          update: {
            hour: mealTime.hour,
            minute: mealTime.minute,
            createdAt: new Date(mealTime.createdAt),
            updatedAt: new Date(mealTime.updatedAt),
          },
          create: {
            id: mealTime.id,
            hour: mealTime.hour,
            minute: mealTime.minute,
            createdAt: new Date(mealTime.createdAt),
            updatedAt: new Date(mealTime.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating meal time ${mealTime.id}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${mealTimes.length} meal times`);
    console.log("");

    // Migrate Recipes
    console.log("📤 Migrating Recipes...");
    const recipes = querySQLite("SELECT * FROM Recipe");
    for (const recipe of recipes) {
      try {
        await postgres.recipe.upsert({
          where: { id: recipe.id },
          update: {
            name: recipe.name,
            description: recipe.description,
            products: recipe.products,
            createdAt: new Date(recipe.createdAt),
            updatedAt: new Date(recipe.updatedAt),
          },
          create: {
            id: recipe.id,
            name: recipe.name,
            description: recipe.description,
            products: recipe.products,
            createdAt: new Date(recipe.createdAt),
            updatedAt: new Date(recipe.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating recipe ${recipe.name}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${recipes.length} recipes`);
    console.log("");

    // Migrate Meals
    console.log("📤 Migrating Meals...");
    const meals = querySQLite("SELECT * FROM Meal");
    for (const meal of meals) {
      try {
        await postgres.meal.upsert({
          where: {
            date_mealTimeId: {
              date: meal.date,
              mealTimeId: meal.mealTimeId,
            },
          },
          update: {
            recipeId: meal.recipeId,
            products: meal.products,
            notes: meal.notes,
            eaten: meal.eaten ? true : false,
            completionNotes: meal.completionNotes,
            createdAt: new Date(meal.createdAt),
            updatedAt: new Date(meal.updatedAt),
          },
          create: {
            id: meal.id,
            date: meal.date,
            mealTimeId: meal.mealTimeId,
            recipeId: meal.recipeId,
            products: meal.products,
            notes: meal.notes,
            eaten: meal.eaten ? true : false,
            completionNotes: meal.completionNotes,
            createdAt: new Date(meal.createdAt),
            updatedAt: new Date(meal.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating meal ${meal.id}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${meals.length} meals`);
    console.log("");

    // Migrate WeightEntries
    console.log("📤 Migrating WeightEntries...");
    const weightEntries = querySQLite("SELECT * FROM WeightEntry");
    for (const entry of weightEntries) {
      try {
        await postgres.weightEntry.upsert({
          where: { id: entry.id },
          update: {
            date: entry.date,
            weightKg: entry.weightKg,
            notes: entry.notes,
            createdAt: new Date(entry.createdAt),
            updatedAt: new Date(entry.updatedAt),
          },
          create: {
            id: entry.id,
            date: entry.date,
            weightKg: entry.weightKg,
            notes: entry.notes,
            createdAt: new Date(entry.createdAt),
            updatedAt: new Date(entry.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating weight entry ${entry.id}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${weightEntries.length} weight entries`);
    console.log("");

    // Migrate WaterIntakes
    console.log("📤 Migrating WaterIntakes...");
    const waterIntakes = querySQLite("SELECT * FROM WaterIntake");
    for (const intake of waterIntakes) {
      try {
        await postgres.waterIntake.upsert({
          where: { id: intake.id },
          update: {
            date: intake.date,
            amountMl: intake.amountMl,
            time: intake.time,
            mealTimeId: intake.mealTimeId,
            notes: intake.notes,
            createdAt: new Date(intake.createdAt),
            updatedAt: new Date(intake.updatedAt),
          },
          create: {
            id: intake.id,
            date: intake.date,
            amountMl: intake.amountMl,
            time: intake.time,
            mealTimeId: intake.mealTimeId,
            notes: intake.notes,
            createdAt: new Date(intake.createdAt),
            updatedAt: new Date(intake.updatedAt),
          },
        });
      } catch (error: any) {
        if (!error.message?.includes("Unique constraint")) {
          console.error(
            `  ⚠️  Error migrating water intake ${intake.id}:`,
            error.message
          );
        }
      }
    }
    console.log(`✅ Migrated ${waterIntakes.length} water intakes`);
    console.log("");

    console.log("✅ Migration completed successfully!");
    console.log("");
    console.log("📊 Summary:");
    console.log(`   Users: ${users.length}`);
    console.log(`   Products: ${products.length}`);
    console.log(`   Meal Times: ${mealTimes.length}`);
    console.log(`   Recipes: ${recipes.length}`);
    console.log(`   Meals: ${meals.length}`);
    console.log(`   Weight Entries: ${weightEntries.length}`);
    console.log(`   Water Intakes: ${waterIntakes.length}`);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    sqlite.close();
    await postgres.$disconnect();
  }
}

migrateData();
