import {
  Controller,
  Get,
  Delete,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
  Patch,
  ForbiddenException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private sanitize(user: any) {
    if (!user) return null;
    const { password, ...rest } = user as any;
    return rest;
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  async getAll(@Req() req: any) {
    const users = await this.usersService.getAll();
    return users.map(this.sanitize);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  async me(@Req() req: any) {
    const user = await this.usersService.findById(req.user.id);
    return this.sanitize(user);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  async findById(
    @Req() req: any,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    // allow admin or the owner
    if (req.user.role !== 'admin' && req.user.id !== id) {
      throw new ForbiddenException('No autorizado');
    }
    const user = await this.usersService.findById(id);
    return this.sanitize(user);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Post()
  async create(
    @Body()
    body: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role: string;
    },
  ) {
    // do NOT hash here; UsersService.create will hash the password
    const created = await this.usersService.create({
      email: body.email,
      password: body.password,
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role ?? 'user',
    });
    return this.sanitize(created);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Patch(':id')
  async updateUserByAdmin(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body()
    body: {
      firstName?: string;
      lastName?: string;
      role?: string;
      password?: string;
    },
  ) {
    const updated = await this.usersService.updateUser(id, body);
    return this.sanitize(updated);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Post('delete/:id')
  async deleteUser(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.deleteUser(id);
  }
}
