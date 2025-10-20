import { IsOptional, IsString } from 'class-validator';

export class UpdateStudentDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    lastName?: string;

    @IsOptional()
    @IsString()
    imgUrl?: string;
}