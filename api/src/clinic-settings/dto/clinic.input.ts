import { InputType, Field, Int } from '@nestjs/graphql';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsEmail,
  IsInt,
  Min,
  Max,
} from 'class-validator';

@InputType()
export class UpdateClinicInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  address?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  city?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  state?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  zipCode?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  phone?: string;

  @Field({ nullable: true })
  @IsEmail()
  @IsOptional()
  email?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  website?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  logoUrl?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  timezone?: string;
}

@InputType()
export class UpdateHoursInput {
  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @Field()
  @IsString()
  openTime: string;

  @Field()
  @IsString()
  closeTime: string;

  @Field({ defaultValue: false })
  @IsBoolean()
  @IsOptional()
  isClosed?: boolean;
}

@InputType()
export class AddStaffInput {
  @Field()
  @IsString()
  userId: string;

  @Field()
  @IsString()
  role: string;
}

@InputType()
export class AppPreferencesInput {
  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  smsEnabled?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  autoSyncEnabled?: boolean;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  theme?: string;
}
