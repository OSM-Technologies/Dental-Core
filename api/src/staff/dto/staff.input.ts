import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsOptional, IsEnum } from 'class-validator';

export enum StaffStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ON_LEAVE = 'ON_LEAVE',
}

@InputType()
export class CreateStaffInput {
  @Field()
  @IsString()
  userId: string;

  @Field()
  @IsString()
  role: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  specialty?: string;
}

@InputType()
export class UpdateStaffInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  role?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  specialty?: string;

  @Field(() => String, { nullable: true })
  @IsEnum(StaffStatus)
  @IsOptional()
  status?: StaffStatus;
}
