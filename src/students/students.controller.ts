import { Controller, Get, Post, Put, Delete, Param, Body, UsePipes, ValidationPipe, ParseUUIDPipe } from '@nestjs/common';
import { StudentsService } from './students.service';
import { CreateStudentDto } from './dto/create-students.dto';
import { UpdateStudentDto } from './dto/update-students.dto';

@Controller('students')
export class StudentsController {

    constructor(private studentsService: StudentsService) {}

    @Get()
    findAll() {
        return this.studentsService.getStudents();
    }

    @Get(':id')
    findOne(@Param('id', new ParseUUIDPipe()) id: string) {
        return this.studentsService.getStudentById(id);
    }

    @Post()
    create(@Body() studentData: CreateStudentDto) {
        return this.studentsService.createStudent(studentData);
    }

    @Put(':id')
    update(@Param('id', new ParseUUIDPipe()) id: string, @Body() studentData: UpdateStudentDto) {
        return this.studentsService.updateStudent(id, studentData);
    }

    @Delete(':id')
    delete(@Param('id', new ParseUUIDPipe()) id: string) {
        return this.studentsService.softDeleteStudent(id);
    }
}