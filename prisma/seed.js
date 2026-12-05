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
    { name: 'Inés', lastName: 'Arias Labaig' },
    { name: 'Clara', lastName: 'Arias Labaig' },
    { name: 'Bianca', lastName: 'Lovisa' },
    { name: 'Nahiara', lastName: 'Rojas' },
    { name: 'Emma', lastName: 'Davies' },
    { name: 'Lourdes', lastName: 'Gonzalez Agis' },
    { name: 'Melina', lastName: 'Rios' },
    { name: 'Stefania', lastName: 'Rios' },
    { name: 'Malena', lastName: 'Morinigo' },
    { name: 'Mora', lastName: 'Jorge' },
    { name: 'Lola', lastName: 'Tabares Mas' },
    { name: 'Juana', lastName: 'Fernández' },
    { name: 'Kimey', lastName: 'Carballo' },
    { name: 'Josefina', lastName: 'De Hoyos' },
    { name: 'Carmela', lastName: 'Battiato Zicarelli' },
    { name: 'Pia', lastName: 'Rodríguez' },
    { name: 'Ainhara', lastName: 'Batalla' },
    { name: 'Brunella', lastName: 'Zabala' },
    // Alumno genérico: el frontend lo busca por name === 'Invitado' y lo muestra primero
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
