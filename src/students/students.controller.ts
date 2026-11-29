import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from 'src/auth/roles.guard';
import { Roles } from 'src/auth/roles.decorator';
import { StudentsService } from './students.service';
import { CreateStudentDto } from './dto/create-students.dto';
import { UpdateStudentDto } from './dto/update-students.dto';

@Controller('students')
export class StudentsController {
  constructor(private studentsService: StudentsService) {}

  @Get()
  async findAll() {
    const students = await this.studentsService.getStudents();
    return {
      status: 'success',
      message: 'Estudiantes obtenidos correctamente',
      data: students,
    };
  }

  @Get(':id')
  async findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    const student = await this.studentsService.getStudentById(id);
    return {
      status: 'success',
      message: 'Estudiante obtenido correctamente',
      data: student,
    };
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Post()
  async create(@Body() studentData: CreateStudentDto) {
    const createdStudent =
      await this.studentsService.createStudent(studentData);
    return {
      status: 'success',
      message: 'Estudiante creado correctamente',
      data: createdStudent,
    };
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Put(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() studentData: UpdateStudentDto,
  ) {
    const updatedStudent = await this.studentsService.updateStudent(
      id,
      studentData,
    );
    return {
      status: 'success',
      message: 'Estudiante actualizado correctamente',
      data: updatedStudent,
    };
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Delete(':id')
  async delete(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.studentsService.softDeleteStudent(id);
    return {
      status: 'success',
      message: 'Estudiante eliminado correctamente',
    };
  }
}
