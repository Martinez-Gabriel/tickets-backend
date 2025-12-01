import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  constructor(
    private users: UsersService,
    private jwt: JwtService,
  ) {}

  async validateUser(email: string, pass: string) {
    const user = await this.users.findByEmail(email);
    if (!user) return null;
    const match = await bcrypt.compare(pass, user.password);
    if (!match) return null;
    const { password, ...rest } = user as any;
    return rest;
  }

  async login(user: any) {
    // include a jti so we can optionally revoke tokens server-side
    const jti = uuidv4();
    const payload = { sub: user.id, email: user.email, role: user.role, jti };
    return { access_token: this.jwt.sign(payload) };
  }

  async register(data: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }) {
    const existing = await this.users.findByEmail(data.email);
    if (existing) {
      throw new UnauthorizedException('Email already in use');
    }
    const hashed = await bcrypt.hash(data.password, 10);
    const created = await this.users.create({
      email: data.email,
      password: hashed,
      firstName: data.firstName,
      lastName: data.lastName,
      role: 'user',
    });
    const { password, ...rest } = created;
    return rest;
  }
}
