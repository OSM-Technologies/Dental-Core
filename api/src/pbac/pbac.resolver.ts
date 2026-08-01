import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import {
  CreateRoleInput,
  RolePermissionInput,
  UpdateRoleInput,
  UserPermissionInput,
  UserRoleInput,
} from './dto/pbac.input';
import {
  EffectivePermissionsPayload,
  PbacPermissionPayload,
  PbacRolePayload,
  PbacUserPayload,
} from './dto/pbac.payload';
import { PbacService } from './pbac.service';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PbacResolver {
  constructor(private readonly service: PbacService) {}

  @Query(() => [PbacRolePayload])
  @RequirePermissions('role.read')
  roles(): Promise<PbacRolePayload[]> {
    return this.service.listRoles();
  }

  @Query(() => [PbacPermissionPayload])
  @RequirePermissions('permission.read')
  permissions(): Promise<PbacPermissionPayload[]> {
    return this.service.listPermissions();
  }

  @Query(() => [PbacUserPayload])
  @RequirePermissions('user.read')
  accessUsers(): Promise<PbacUserPayload[]> {
    return this.service.listUsers();
  }

  @Query(() => EffectivePermissionsPayload)
  @RequirePermissions('user.read', 'permission.read')
  effectivePermissions(
    @Args('userId') userId: string,
  ): Promise<EffectivePermissionsPayload> {
    return this.service.getEffectivePermissions(userId);
  }

  @Mutation(() => PbacRolePayload)
  @RequirePermissions('role.create')
  createRole(
    @Args('input') input: CreateRoleInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<PbacRolePayload> {
    return this.service.createRole(user.sub, input);
  }

  @Mutation(() => PbacRolePayload)
  @RequirePermissions('role.update')
  updateRole(
    @Args('id') id: string,
    @Args('input') input: UpdateRoleInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<PbacRolePayload> {
    return this.service.updateRole(user.sub, id, input);
  }

  @Mutation(() => PbacRolePayload)
  @RequirePermissions('role.update', 'permission.assign')
  assignPermissionToRole(
    @Args('input') input: RolePermissionInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<PbacRolePayload> {
    return this.service.assignPermissionToRole(user.sub, input);
  }

  @Mutation(() => PbacRolePayload)
  @RequirePermissions('role.update', 'permission.assign')
  removePermissionFromRole(
    @Args('input') input: RolePermissionInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<PbacRolePayload> {
    return this.service.removePermissionFromRole(user.sub, input);
  }

  @Mutation(() => EffectivePermissionsPayload)
  @RequirePermissions('role.assign', 'user.update')
  assignRoleToUser(
    @Args('input') input: UserRoleInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<EffectivePermissionsPayload> {
    return this.service.assignRoleToUser(user.sub, input);
  }

  @Mutation(() => EffectivePermissionsPayload)
  @RequirePermissions('role.assign', 'user.update')
  removeRoleFromUser(
    @Args('input') input: UserRoleInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<EffectivePermissionsPayload> {
    return this.service.removeRoleFromUser(user.sub, input);
  }

  @Mutation(() => EffectivePermissionsPayload)
  @RequirePermissions('permission.assign', 'user.update')
  assignUserPermission(
    @Args('input') input: UserPermissionInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<EffectivePermissionsPayload> {
    return this.service.assignUserPermission(user.sub, input);
  }

  @Mutation(() => EffectivePermissionsPayload)
  @RequirePermissions('permission.assign', 'user.update')
  removeUserPermission(
    @Args('userId') userId: string,
    @Args('permissionCode') permissionCode: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<EffectivePermissionsPayload> {
    return this.service.removeUserPermission(
      user.sub,
      userId,
      permissionCode,
    );
  }
}
