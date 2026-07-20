import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { ConfigService } from 'src/config/config.service';
import { PrismaClient } from 'src/generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(protected readonly configService: ConfigService) {
    const {
      host,
      port,
      username: user,
      password,
      database,
    } = configService.get('database.postgres');

    const adapter = new PrismaPg({ host, port, user, password, database });

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
