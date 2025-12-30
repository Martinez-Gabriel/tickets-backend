**Tickets Backend**

Este repositorio contiene el backend de gestión de entradas (tickets) construido con NestJS, Prisma (PostgreSQL) y funcionalidades para autenticación JWT, generación de códigos QR, envío de correos y manejo de estudiantes/tickets.

**Características**

- **API REST**: CRUD para usuarios, estudiantes y tickets.
- **Autenticación**: JWT con roles simples (admin, user).
- **Generación de QR**: Códigos únicos por ticket.
- **Mailing**: Plantillas y envío SMTP para confirmaciones y tickets.
- **Prisma**: ORM con migraciones y seed.

**Stack técnico**

- **Backend**: NestJS (TypeScript)
- **Base de datos**: PostgreSQL (via Prisma)
- **Auth**: `@nestjs/jwt` / `passport-jwt`
- **Mail**: `nodemailer`
- **QR**: `qrcode`
- **Imágenes**: `sharp`

**Requisitos**

- Node.js >= 18
- pnpm (o npm/yarn)
- Docker (opcional, para levantar PostgreSQL)

**Variables de entorno**
Configura las siguientes variables en un fichero `.env` o en tu entorno de despliegue:

- **`DATABASE_URL`**: URL de conexión a PostgreSQL (ej: `postgresql://user:pass@host:5432/dbname`).
- **`JWT_SECRET`**: Secret para firmar tokens JWT.
- **`PORT`**: Puerto en que corre la app (por defecto `3000`).
- **`FRONTEND_URL`**: URL permitida por CORS para el frontend.
- **SMTP (mailing)**:
  - **`SMTP_HOST`**
  - **`SMTP_PORT`**
  - **`SMTP_SECURE`** (`true`|`false`)
  - **`SMTP_USER`**
  - **`SMTP_PASS`**
  - **`FROM_EMAIL`** (opcional, email remitente)
- **`SHARP_CONCURRENCY`**: (opcional) concurrencia para `sharp`.

**Instalación y ejecución local**

1. Clona el repositorio:

```bash
git clone <repo>
cd tickets-backend
```

2. Instala dependencias:

```bash
pnpm install
```

3. Configura `.env` con las variables indicadas.

4. Ejecuta migraciones y seed (Prisma):

```bash
npx prisma migrate dev --name init
pnpm run seed
```

5. Ejecuta en desarrollo:

```bash
pnpm run start:dev
```

6. Para producción (build + start):

```bash
pnpm run build
pnpm run start:prod
```

**Docker (opcional)**
Si prefieres usar Docker, hay un `docker-compose.yml` en el repo. Para levantar la base de datos y la app (si está configurada):

```bash
docker-compose up --build
```

**Prisma & migraciones**

- El esquema de Prisma está en `prisma/schema.prisma` y usa la variable `DATABASE_URL`.
- Para crear una migración nueva en desarrollo:

```bash
npx prisma migrate dev --name <descripcion>
```

- Para aplicar migraciones en producción:

```bash
npx prisma migrate deploy
```

**Scripts útiles**

```bash
pnpm run start:dev    # modo desarrollo (hot reload)
pnpm run build        # compila a dist/
pnpm run seed         # ejecuta prisma/seed.js
```

**Notas sobre funcionalidades**

- Autenticación: El módulo de auth usa `process.env.JWT_SECRET`.
- Mailing: `src/mailing/mailing.service.ts` lee las variables `SMTP_*` y `FROM_EMAIL`.
- QR y tickets: La lógica de QR y generación de tickets está en el módulo `tickets`.

**Endpoints y uso rápido**

- Revisa los endpoints de ejemplo en la carpeta `rest-endpoints/` para llamadas HTTP rápidas con herramientas como VSCode REST Client o Insomnia/Postman.
