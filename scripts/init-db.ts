import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create default meal times if none exist
  const mealTimesCount = await prisma.mealTime.count()
  if (mealTimesCount === 0) {
    const defaultMealTimes = [
      { hour: 8, minute: 0 },   // 08:00
      { hour: 11, minute: 0 },  // 11:00
      { hour: 14, minute: 0 },  // 14:00
      { hour: 17, minute: 0 },  // 17:00
      { hour: 20, minute: 0 },  // 20:00
    ]

    for (const mt of defaultMealTimes) {
      await prisma.mealTime.create({
        data: mt,
      })
    }
    console.log('✅ Default meal times created (5 meals per day)')
  } else {
    console.log('✅ Meal times already exist')
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

