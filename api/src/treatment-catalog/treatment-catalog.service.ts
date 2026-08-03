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
import {
  TreatmentOptionPayload,
  TreatmentPayload,
} from './dto/treatment.payload';

const LIST_LIMIT = 500;
const OPTION_LIMIT = 50;

interface TreatmentUsage {
  usageCount: number;
  completed: number;
}

@Injectable()
export class TreatmentCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clinicId: string, search?: string): Promise<TreatmentPayload[]> {
    const where: Record<string, unknown> = { clinicId };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    const items = await this.prisma.treatment.findMany({
      where,
      take: LIST_LIMIT,
      orderBy: { createdAt: 'desc' },
    });
    const usage = await this.usageByTreatment(
      clinicId,
      items.map((t) => t.id),
    );
    return items.map((t) => this.map(t, usage.get(t.id)));
  }

  async findOptions(
    clinicId: string,
    search?: string,
  ): Promise<TreatmentOptionPayload[]> {
    const items = await this.prisma.treatment.findMany({
      where: {
        clinicId,
        isActive: true,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                {
                  description: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            }
          : {}),
      },
      take: OPTION_LIMIT,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        price: true,
        estimatedDuration: true,
      },
    });

    return items.map((treatment) => ({
      id: treatment.id,
      name: treatment.name,
      price: Number(treatment.price),
      estimatedDuration: treatment.estimatedDuration,
    }));
  }

  async findOne(id: string, clinicId: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findFirst({
      where: { id, clinicId },
    });
    if (!treatment) throw new NotFoundException('Treatment not found');
    const usage = await this.usageByTreatment(clinicId, [id]);
    return this.map(treatment, usage.get(id));
  }

  async create(
    input: CreateTreatmentInput,
    clinicId: string,
  ): Promise<TreatmentPayload> {
    const name = this.normalizeName(input.name);
    await this.assertNameAvailable(clinicId, name);
    const created = await this.prisma.treatment.create({
      data: { ...input, clinicId, name },
    });
    return this.map(created);
  }

  async update(
    id: string,
    input: UpdateTreatmentInput,
    clinicId: string,
  ): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findFirst({
      where: { id, clinicId },
    });
    if (!treatment) throw new NotFoundException('Treatment not found');
    const data: UpdateTreatmentInput = { ...input };
    if (input.name) {
      const name = this.normalizeName(input.name);
      data.name = name;
      await this.assertNameAvailable(clinicId, name, id);
    }
    const updated = await this.prisma.treatment.update({
      where: { id },
      data,
    });
    return this.map(updated);
  }

  async deactivate(id: string, clinicId: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findFirst({
      where: { id, clinicId },
    });
    if (!treatment) throw new NotFoundException('Treatment not found');
    const updated = await this.prisma.treatment.update({
      where: { id },
      data: { isActive: false },
    });
    return this.map(updated);
  }

  async reactivate(id: string, clinicId: string): Promise<TreatmentPayload> {
    const treatment = await this.prisma.treatment.findFirst({
      where: { id, clinicId },
    });
    if (!treatment) throw new NotFoundException('Treatment not found');
    const updated = await this.prisma.treatment.update({
      where: { id },
      data: { isActive: true },
    });
    return this.map(updated);
  }

  private normalizeName(name: string): string {
    return name.trim().replace(/\s+/g, ' ');
  }

  private async assertNameAvailable(
    clinicId: string,
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const dup = await this.prisma.treatment.findFirst({
      where: {
        clinicId,
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (dup)
      throw new ConflictException('A treatment with this name already exists');
  }

  private async usageByTreatment(
    clinicId: string,
    ids: string[],
  ): Promise<Map<string, TreatmentUsage>> {
    const usage = new Map<string, TreatmentUsage>();
    if (ids.length === 0) return usage;
    const [all, completed] = await Promise.all([
      this.prisma.appointment.groupBy({
        by: ['treatmentId'],
        where: {
          clinicId,
          treatmentId: { in: ids },
          status: { not: 'CANCELLED' },
        },
        _count: { _all: true },
      }),
      this.prisma.appointment.groupBy({
        by: ['treatmentId'],
        where: {
          clinicId,
          treatmentId: { in: ids },
          status: 'COMPLETED',
        },
        _count: { _all: true },
      }),
    ]);
    for (const g of all) {
      if (g.treatmentId) usage.set(g.treatmentId, { usageCount: g._count._all, completed: 0 });
    }
    for (const g of completed) {
      if (g.treatmentId) {
        const entry = usage.get(g.treatmentId) ?? { usageCount: 0, completed: 0 };
        entry.completed = g._count._all;
        usage.set(g.treatmentId, entry);
      }
    }
    return usage;
  }

  private map(t: Treatment, usage?: TreatmentUsage): TreatmentPayload {
    const price = Number(t.price);
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      price,
      estimatedDuration: t.estimatedDuration,
      isActive: t.isActive,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
      usageCount: usage?.usageCount ?? 0,
      confirmedRevenue: Math.round((usage?.completed ?? 0) * price * 100) / 100,
    };
  }
}
