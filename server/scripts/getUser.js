require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main(){
  const id = 'cmrvqkb900002siuj8561wmnk';
  const user = await prisma.user.findUnique({ where: { id } });
  console.log('User row:', user);
}

main().catch(e=>{ console.error(e); process.exit(1); }).finally(()=>prisma.$disconnect());
