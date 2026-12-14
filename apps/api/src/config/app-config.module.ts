import { AppConfig } from '@jarvis/config';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  providers: [{ provide: AppConfig, useValue: new AppConfig() }],
  exports: [AppConfig],
})
export class AppConfigModule {}
