import { PrismaService } from 'src/prisma.service';
import { CreateStudentDto } from './dto/create-students.dto';
import { UpdateStudentDto } from './dto/update-students.dto';
import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class StudentsService {
  constructor(private prisma: PrismaService) {}

  async getStudents() {
    return this.prisma.student.findMany({
      where: { deletedAt: null },
    });
  }

  async getStudentById(id: string) {
    const student = await this.prisma.student.findFirst({
      where: { id, deletedAt: null },
    });
    if (!student) {
      throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
    }
    return student;
  }

  async createStudent(studentData: CreateStudentDto) {
    try {
      return await this.prisma.student.create({ data: studentData });
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un estudiante con esos datos únicos',
        );
      }
      throw new InternalServerErrorException('Error al crear el estudiante');
    }
  }

  async updateStudent(id: string, studentData: UpdateStudentDto) {
    const exists = await this.prisma.student.findFirst({
      where: { id, deletedAt: null },
    });
    if (!exists) {
      throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
    }
    try {
      return await this.prisma.student.update({
        where: { id },
        data: studentData,
      });
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un estudiante con esos datos únicos',
        );
      }
      throw new InternalServerErrorException(
        'Error al actualizar el estudiante',
      );
    }
  }

  async softDeleteStudent(id: string) {
    const student = await this.prisma.student.findFirst({
      where: { id, deletedAt: null },
    });
    if (!student) {
      throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
    }
    try {
      return await this.prisma.student.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
    } catch (e) {
      if (e instanceof HttpException) throw e;
      throw new InternalServerErrorException('Error al eliminar el estudiante');
    }
  }
}
