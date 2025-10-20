import { IsString, MinLength, IsNotEmpty } from 'class-validator';

export class CreateStudentDto {
    @IsString()
    @MinLength(3)
    @IsNotEmpty()
    name: string;

    @IsString()
    @MinLength(3)
    @IsNotEmpty()
    lastName: string;

    @IsString()
    imgUrl: string;
}