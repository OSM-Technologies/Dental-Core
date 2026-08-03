import { InputType, Field } from '@nestjs/graphql';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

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
export class CreateStaffUserInput {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  firstName: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  lastName: string;

  @Field()
  @IsEmail()
  email: string;

  @Field()
  @IsString()
  roleCode: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  specialty?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one number',
  })
  password?: string;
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

@InputType()
export class UpdateStaffPasswordInput {
  @Field()
  @IsString()
  userId: string;

  @Field()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one number',
  })
  newPassword: string;
}
