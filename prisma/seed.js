// CommonJS para que funcione con cualquier versión de Node (incluida la de la imagen Docker)
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Validar antes de tocar la base, así un .env incompleto no borra nada
  const required = [
    'ADM_EMAIL',
    'ADM_PASSWORD',
    'DOOR1_EMAIL',
    'DOOR1_PASSWORD',
    'DOOR2_EMAIL',
    'DOOR2_PASSWORD',
  ];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(
      `Faltan variables de entorno para crear los usuarios: ${missing.join(', ')}`,
    );
  }

  // ====== STUDENTS (existing) ======
  const students = [
    { name: 'Briana', lastName: 'Fierro' },
    { name: 'Josefina', lastName: 'Ferrara' },
    { name: 'Oriana', lastName: 'Dillon' },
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

  // Limpia y carga students
  await prisma.student.deleteMany();
  await prisma.student.createMany({ data: students });
  console.log('✅ Students insertados correctamente');

  // ====== USUARIOS DEL SISTEMA ======
  // Roles que usa la app:
  //   admin -> panel de pagos: ve las reservas, confirma el pago y envía las entradas
  //   user  -> personal de puerta: escanea los QR y ve accesos y estadísticas
  // Las credenciales se toman SOLO de variables de entorno (sin valores por defecto).
  const users = [
    {
      email: process.env.ADM_EMAIL,
      password: process.env.ADM_PASSWORD,
      firstName: 'Admin',
      lastName: 'Pagos',
      role: 'admin',
    },
    {
      email: process.env.DOOR1_EMAIL,
      password: process.env.DOOR1_PASSWORD,
      firstName: 'Puerta',
      lastName: '1',
      role: 'user',
    },
    {
      email: process.env.DOOR2_EMAIL,
      password: process.env.DOOR2_PASSWORD,
      firstName: 'Puerta',
      lastName: '2',
      role: 'user',
    },
  ];

  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    const data = {
      password: hash,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
    };
    await prisma.user.upsert({
      where: { email: u.email },
      update: data,
      create: { email: u.email, ...data },
    });
    console.log(`✅ Usuario ${u.role} listo: ${u.email}`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Error cargando datos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
