import { Test, TestingModule } from '@nestjs/testing';
import { REQUIRED_PERMISSIONS_KEY } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { LaboratoryOrdersResolver } from './laboratory-orders.resolver';
import { LaboratoryOrdersService } from './laboratory-orders.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockService = () => ({
  listLaboratories: jest.fn(),
  findLaboratoryById: jest.fn(),
  createLaboratory: jest.fn(),
  updateLaboratory: jest.fn(),
  deactivateLaboratory: jest.fn(),
  reactivateLaboratory: jest.fn(),
  listOrders: jest.fn(),
  listOrdersByPatient: jest.fn(),
  findOrderById: jest.fn(),
  getSummary: jest.fn(),
  createLaboratoryOrder: jest.fn(),
  updateLaboratoryOrder: jest.fn(),
  requestOrder: jest.fn(),
  markSent: jest.fn(),
  markInProgress: jest.fn(),
  markReady: jest.fn(),
  markDelivered: jest.fn(),
  cancelOrder: jest.fn(),
});

describe('LaboratoryOrdersResolver', () => {
  let resolver: LaboratoryOrdersResolver;
  let service: ReturnType<typeof mockService>;

  const user = {
    sub: 'u1',
    clinicId: 'clinic-1',
    email: 'admin@test.com',
    roles: ['ADMIN'],
    permissions: ['laboratory_order.create', 'laboratory_order.cost.read'],
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        LaboratoryOrdersResolver,
        { provide: LaboratoryOrdersService, useFactory: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    resolver = mod.get(LaboratoryOrdersResolver);
    service = mod.get(LaboratoryOrdersService);
  });

  it('delegates createLaboratoryOrder with authenticated user id', () => {
    service.createLaboratoryOrder.mockResolvedValue({ id: 'lo1' });
    const input = {
      patientId: 'p1',
      staffId: 's1',
      laboratoryId: 'lab1',
      workType: 'CROWN',
      toothNumbers: [11],
      description: 'Corona',
    };

    resolver.createLaboratoryOrder(input, user);

    expect(service.createLaboratoryOrder).toHaveBeenCalledWith(
      input,
      'u1',
      'clinic-1',
      true,
    );
  });

  it('hides costs when user lacks cost permission', () => {
    service.listOrders.mockResolvedValue({ items: [], total: 0, skip: 0, take: 20 });
    resolver.laboratoryOrders({}, 0, 20, {
      ...user,
      permissions: ['laboratory_order.read'],
    });

    expect(service.listOrders).toHaveBeenCalledWith('clinic-1', {}, 0, 20, false);
  });

  it('sets PBAC metadata on create order mutation', () => {
    const metadata = Reflect.getMetadata(
      REQUIRED_PERMISSIONS_KEY,
      resolver.createLaboratoryOrder,
    );

    expect(metadata).toEqual(['laboratory_order.create']);
  });
});
