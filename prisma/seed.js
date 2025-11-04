import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // ====== STUDENTS (existing) ======
  const students = [
    { name: 'Corina', lastName: 'Rivas' },
    { name: 'Lourdes', lastName: 'Gonzalez' },
    { name: 'Melina', lastName: 'Rios' },
    { name: 'Ellen', lastName: 'Rivero' },
    { name: 'Maiti', lastName: 'Rivero' },
    { name: 'Bianca', lastName: 'Lovisa' },
    { name: 'Josefina', lastName: 'Reiman' },
    { name: 'Amelie', lastName: 'Spitaleri' },
    { name: 'Rufina', lastName: 'Romero' },
    { name: 'Emma', lastName: 'Meier' },
    { name: 'Renata', lastName: 'Lucero' },
    { name: 'Francesca', lastName: 'Feito' },
    { name: 'Aria', lastName: 'Haag' },
    { name: 'Delfina', lastName: 'Barbarelli' },
    { name: 'Juliana', lastName: 'Horoch' },
    { name: 'Ambar', lastName: 'Nunes' },
    { name: 'Malena', lastName: 'Morinigo' },
    { name: 'Juana', lastName: 'Fernandez Garcia' },
    { name: 'Lucia', lastName: 'Aragon Pirraglia' },
    { name: 'Luz', lastName: 'Albornoz Alvarado' },
    { name: 'Mora', lastName: 'Jorge' },
    { name: 'Lola', lastName: 'Tabares Mas' },
    { name: 'Lourdes', lastName: 'Raspanti Rey' },
    { name: 'Agostina', lastName: 'Pelozo' },
    { name: 'Isabella', lastName: 'Blanco Gianoli' },
    { name: 'Ines', lastName: 'Arias Labaig' },
    { name: 'Liz', lastName: 'Gimenez' },
    { name: 'Diana', lastName: 'Cohello' },
    { name: 'Cecilia', lastName: 'Celestino' },
    { name: 'Paulo', lastName: 'Maltese' },
    { name: 'Mia', lastName: 'Albornoz Alvarado' },
    { name: 'Trinidad', lastName: 'Szakiel' },
    { name: 'Bianca', lastName: 'Barretto' },
    { name: 'Alma', lastName: 'Barretto' },
    { name: 'Lourdes', lastName: 'Muso' },
    { name: 'Josefina', lastName: 'De Hoyos' },
    { name: 'Francesca', lastName: 'Gimenez' },
    { name: 'Clara', lastName: 'Arias Labaig' },
    { name: 'Roberto', lastName: 'Perez' },
    { name: 'Invitado', lastName: '' },
  ];

  // Limpia y carga students (idempotente para pruebas)
  await prisma.student.deleteMany();
  await prisma.student.createMany({ data: students });
  console.log('✅ Students insertados correctamente');

  // ====== USERS (seed: admin + user) ======
  // Puedes sobrescribir con variables de entorno:
  const adminEmail = process.env.ADM_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADM_PASSWORD || 'AdminPass123!';

  const adminHash = await bcrypt.hash(adminPassword, 10);

  // upsert admin (idempotente)
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: adminHash,
      firstName: 'Mart',
      lastName: 'Ware',
      role: 'admin',
    },
    create: {
      email: adminEmail,
      password: adminHash,
      firstName: 'Mart',
      lastName: 'Ware',
      role: 'admin',
    },
  });

  console.log(`✅ Users upserted: admin=${adminEmail}, user=${userEmail}`);
}

main()
  .catch((e) => {
    console.error('❌ Error cargando datos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
