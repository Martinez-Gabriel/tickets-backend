import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStudentDto } from './dto/create-students.dto';
import { UpdateStudentDto } from './dto/update-students.dto';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class StudentsService {

    constructor(private prisma: PrismaService) {}

    async getStudents() {
        return await this.prisma.student.findMany({
            where: { deletedAt: null },
        });
    }

    async getStudentById(id: string) {
        const student = await this.prisma.student.findFirst({ where: { id, deletedAt: null } });

        if (!student) {
            throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
        }
        return student;
    }

    async createStudent(studentData: CreateStudentDto) {
        return await this.prisma.student.create({ data: studentData });
    }

    async updateStudent(id: string, studentData: UpdateStudentDto) {
        const studentIndex = await this.prisma.student.findFirst({ where: { id, deletedAt: null } });
        if (!studentIndex) {
            throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
        }
        return await this.prisma.student.update({ where: { id }, data: studentData });
    }

    async softDeleteStudent(id: string) {
        const student = await this.prisma.student.findFirst({ where: { id, deletedAt: null } });
        if (!student) {
            throw new NotFoundException(`Estudiante con ID: ${id} no encontrado`);
        }
        return await this.prisma.student.update({ where: { id }, data: { deletedAt: new Date() } });
    }
}
