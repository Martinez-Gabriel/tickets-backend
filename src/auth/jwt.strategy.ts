import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { TokenService } from './token.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private tokenService: TokenService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET || 'change_this_in_prod',
    });
  }

  async validate(payload: any) {
    // if token was revoked, forbid
    const jti = payload?.jti;
    if (this.tokenService.isRevoked(jti)) {
      throw new UnauthorizedException('Token revoked');
    }
    // include jti so controllers can revoke it on logout
    return { id: payload.sub, email: payload.email, role: payload.role, jti };
  }
}
