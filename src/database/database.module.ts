import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as path from 'path';
import * as fs from 'fs';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbType = config.get<string>('database.type');
        const isProd = config.get<string>('nodeEnv') === 'production';

        const entities = [path.join(__dirname, '..', '**', '*.entity{.ts,.js}')];

        if (dbType === 'postgres') {
          return {
            type: 'postgres' as const,
            host: config.get<string>('database.host'),
            port: config.get<number>('database.port'),
            username: config.get<string>('database.username'),
            password: config.get<string>('database.password'),
            database: config.get<string>('database.database'),
            ssl: config.get<boolean>('database.ssl') ? { rejectUnauthorized: false } : false,
            entities,
            synchronize: !isProd,
            logging: !isProd,
          };
        }

        // Default: sqlite — zero external setup, works immediately after `npm install`.
        const sqlitePath = config.get<string>('database.sqlitePath');
        const dir = path.dirname(sqlitePath);
        if (dir && !fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }

        return {
          type: 'better-sqlite3' as const,
          database: sqlitePath,
          entities,
          synchronize: true,
          logging: false,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
