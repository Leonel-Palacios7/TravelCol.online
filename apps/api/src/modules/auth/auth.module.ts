import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { MfaService } from './mfa.service';
import { PasswordBreachService } from './password-breach.service';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionService, MfaService, PasswordBreachService],
  exports: [AuthService, SessionService, MfaService],
})
export class AuthModule {}
