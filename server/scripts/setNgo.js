require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const id = 'cmrvqkb900002siuj8561wmnk';
  const updated = await prisma.user.update({
    where: { id },
    data: { role: 'NGO', lat: 37.77, lng: -122.42, capacity: 50 },
  });
  console.log('Updated user:', updated);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
