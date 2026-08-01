import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import type { Treatment } from '../generated/prisma/client';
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
    const items = await this.prisma.treatment.findMany({
      where,
      take: 500,
      orderBy: { createdAt: 'desc' },
    });
    return items.map((t) => this.map(t));
  }

  async findOne(id: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findUnique({ where: { id } });
    if (!treatment) throw new NotFoundException('Treatment not found');
    return this.map(treatment);
  }

  async create(input: CreateTreatmentInput): Promise<TreatmentPayload> {
    const existing = await this.prisma.treatment.findUnique({
      where: { name: input.name },
    });
    if (existing)
      throw new ConflictException('A treatment with this name already exists');
    const created = await this.prisma.treatment.create({ data: input });
    return this.map(created);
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
    const updated = await this.prisma.treatment.update({ where: { id }, data: input });
    return this.map(updated);
  }

  async deactivate(id: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findUnique({ where: { id } });
    if (!treatment) throw new NotFoundException('Treatment not found');
    const updated = await this.prisma.treatment.update({
      where: { id },
      data: { isActive: false },
    });
    return this.map(updated);
  }

  private map(t: Treatment): TreatmentPayload {
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      price: Number(t.price),
      estimatedDuration: t.estimatedDuration,
      isActive: t.isActive,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  }
}
