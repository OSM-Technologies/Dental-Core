import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreateTreatmentInput,
  UpdateTreatmentInput,
} from './dto/treatment.input';
import { TreatmentPayload } from './dto/treatment.payload';

@Injectable()
export class TreatmentCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string): Promise<TreatmentPayload[]> {
    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.treatment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findUnique({ where: { id } });
    if (!treatment) throw new NotFoundException('Treatment not found');
    return treatment;
  }

  async create(input: CreateTreatmentInput): Promise<TreatmentPayload> {
    const existing = await this.prisma.treatment.findUnique({
      where: { name: input.name },
    });
    if (existing)
      throw new ConflictException('A treatment with this name already exists');
    return this.prisma.treatment.create({ data: input });
  }

  async update(
    id: string,
    input: UpdateTreatmentInput,
  ): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findUnique({ where: { id } });
    if (!treatment) throw new NotFoundException('Treatment not found');
    if (input.name && input.name !== treatment.name) {
      const dup = await this.prisma.treatment.findUnique({
        where: { name: input.name },
      });
      if (dup)
        throw new ConflictException(
          'A treatment with this name already exists',
        );
    }
    return this.prisma.treatment.update({ where: { id }, data: input });
  }

  async deactivate(id: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findUnique({ where: { id } });
    if (!treatment) throw new NotFoundException('Treatment not found');
    return this.prisma.treatment.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
