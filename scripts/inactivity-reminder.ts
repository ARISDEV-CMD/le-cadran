import { prisma } from '../src/lib/prisma'
import { sendNotificationToUser } from '../src/lib/notifications'
import { subDays } from 'date-fns'

async function sendInactivityReminders() {
  console.log('Running inactivity reminders check...')
  
  // Find users who haven't been active for more than 30 days
  const thirtyDaysAgo = subDays(new Date(), 30)
  
  const inactiveUsers = await prisma.user.findMany({
    where: {
      lastActiveAt: {
        lt: thirtyDaysAgo,
      },
      role: 'CUSTOMER',
    },
    select: {
      id: true,
      name: true,
    },
  })

  console.log(`Found ${inactiveUsers.length} inactive users.`)

  for (const user of inactiveUsers) {
    try {
      await sendNotificationToUser(
        user.id,
        `Le Cadran vous manque ?`,
        `Bonjour ${user.name || ''}, découvrez nos nouveautés et profitez de nos offres exclusives.`
      )
      
      // Update lastActiveAt to avoid spamming them every day
      await prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      })
    } catch (error) {
      console.error(`Failed to send reminder to user ${user.id}:`, error)
    }
  }

  console.log('Inactivity reminders check complete.')
}

sendInactivityReminders()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
