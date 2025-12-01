import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  getAll() {
    return this.prisma.user.findMany();
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
    role?: string;
  }) {
    // hash the password here to centralize logic
    return (async () => {
      const hashed = await bcrypt.hash(data.password, 10);
      return this.prisma.user.create({
        data: {
          email: data.email,
          password: hashed,
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          role: data.role ?? 'user',
        },
      });
    })();
  }

  upsertAdmin(
    email: string,
    passwordHash: string,
    firstName = 'admin',
    lastName = '',
  ) {
    return this.prisma.user.upsert({
      where: { email },
      update: { password: passwordHash, firstName, role: 'admin' },
      create: {
        email,
        password: passwordHash,
        firstName,
        lastName,
        role: 'admin',
      },
    });
  }

  deleteUser(id: string) {
    return this.prisma.user.delete({ where: { id } });
  }

  async updateUser(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      role?: string;
      password?: string;
    },
  ) {
    const updateData: any = {};
    if (data.firstName !== undefined) updateData.firstName = data.firstName;
    if (data.lastName !== undefined) updateData.lastName = data.lastName;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.password !== undefined) {
      const hashed = await bcrypt.hash(data.password, 10);
      updateData.password = hashed;
    }

    return this.prisma.user.update({ where: { id }, data: updateData });
  }
}
