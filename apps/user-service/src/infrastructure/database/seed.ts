import prisma from "./prisma";

async function main() {
  const users = await Promise.all([
    prisma.user.upsert({
      where: {email: 'alice@example.com'},
      update: {},
      create: {
        email: 'alice@example.com',
        name: 'alice'
      }
    }),
    prisma.user.upsert({
      where: {email: 'bob@example.com'},
      update: {},
      create: {
        email: 'bob@example.com',
        name: 'Bob smith'
      }
    })
  ])

  console.log('Created user: ', users)
}

main()
  .catch((e) => {
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect();
  })