import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthGuard } from '@nestjs/passport';
import { TokenService } from './token.service';

@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private tokenService: TokenService,
  ) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    const user = await this.auth.validateUser(body.email, body.password);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');
    return this.auth.login(user);
  }

  @Post('register')
  async register(
    @Body()
    body: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
      name?: string;
    },
  ) {
    return (this.auth as any).register({
      email: body.email,
      password: body.password,
      firstName: body.firstName ?? body.name ?? undefined,
      lastName: body.lastName ?? undefined,
    });
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    const user: any = (req as any).user;
    const jti = user?.jti;
    if (jti) {
      this.tokenService.revoke(jti);
    }
    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return res.json({ status: 'success', message: 'Logged out' });
  }
}
