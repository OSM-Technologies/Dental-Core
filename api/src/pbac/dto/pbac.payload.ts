import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PbacPermissionPayload {
  @Field(() => ID)
  id: string;

  @Field()
  code: string;

  @Field()
  name: string;

  @Field()
  module: string;

  @Field()
  action: string;

  @Field()
  isActive: boolean;
}

@ObjectType()
export class PbacRolePayload {
  @Field(() => ID)
  id: string;

  @Field()
  code: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  isSystem: boolean;

  @Field()
  isActive: boolean;

  @Field(() => [PbacPermissionPayload])
  permissions: PbacPermissionPayload[];
}

@ObjectType()
export class PbacUserPayload {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field()
  status: string;

  @Field(() => [String])
  roles: string[];
}

@ObjectType()
export class UserDirectPermissionPayload {
  @Field()
  code: string;

  @Field()
  allowed: boolean;
}

@ObjectType()
export class EffectivePermissionsPayload {
  @Field(() => ID)
  userId: string;

  @Field()
  email: string;

  @Field()
  isActive: boolean;

  @Field(() => [String])
  roles: string[];

  @Field(() => [String])
  permissions: string[];

  @Field(() => [UserDirectPermissionPayload])
  directPermissions: UserDirectPermissionPayload[];
}
