import { AppConfig } from '@jarvis/config';
import { defineConfig } from 'prisma/config';

const config = new AppConfig();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: config.database.url },
});
