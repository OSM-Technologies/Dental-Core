import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

@InputType()
export class CreateRoleInput {
  @Field()
  @IsString()
  @MaxLength(80)
  code: string;

  @Field()
  @IsString()
  @MaxLength(120)
  name: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}

@InputType()
export class UpdateRoleInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

@InputType()
export class RolePermissionInput {
  @Field()
  @IsString()
  roleCode: string;

  @Field()
  @IsString()
  permissionCode: string;
}

@InputType()
export class UserRoleInput {
  @Field()
  @IsString()
  userId: string;

  @Field()
  @IsString()
  roleCode: string;
}

@InputType()
export class UserPermissionInput {
  @Field()
  @IsString()
  userId: string;

  @Field()
  @IsString()
  permissionCode: string;

  @Field(() => Boolean, { defaultValue: true })
  @IsBoolean()
  allowed: boolean;
}
