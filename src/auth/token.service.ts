import { Injectable } from '@nestjs/common';

@Injectable()
export class TokenService {
  // In-memory revoked token store (process-lifetime). For production
  // use a persistent store (redis, db) so revocations survive restarts.
  private revoked = new Set<string>();

  revoke(jti: string) {
    if (!jti) return;
    this.revoked.add(jti);
  }

  isRevoked(jti?: string) {
    if (!jti) return false;
    return this.revoked.has(jti);
  }

  // optional helper to clear all (for tests)
  clear() {
    this.revoked.clear();
  }
}
