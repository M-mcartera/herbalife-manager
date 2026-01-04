import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/auth'

const prisma = new PrismaClient()

async function main() {
  // Check if admin user exists
  const adminExists = await prisma.user.findUnique({
    where: { username: 'admin' },
  })

  if (!adminExists) {
    const hashedPassword = await hashPassword('admin')
    await prisma.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
      },
    })
    console.log('✅ Default admin user created:')
    console.log('   Username: admin')
    console.log('   Password: admin')
    console.log('   ⚠️  Please change the password after first login!')
  } else {
    console.log('✅ Admin user already exists')
  }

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

