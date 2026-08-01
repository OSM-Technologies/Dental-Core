import { InputType, Field, ID } from '@nestjs/graphql';
import {
  IsString,
  IsOptional,
  IsEmail,
  IsDateString,
  IsBoolean,
  IsIn,
  Matches,
  MinLength,
  MaxLength,
} from 'class-validator';

const PHONE_PATTERN = /^(?=(?:\D*\d){7,15}\D*$)\+?[\d\s().-]+$/;

@InputType()
export class CreatePatientInput {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;

  @Field({ nullable: true })
  @IsEmail()
  @IsOptional()
  email?: string;

  @Field()
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'phone must be a valid phone number',
  })
  @MinLength(7)
  @MaxLength(20)
  phone: string;

  @Field()
  @IsDateString()
  dateOfBirth: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @IsIn(['Male', 'Female', 'Other', 'Prefer not to say'])
  gender?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  address?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  allergies?: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  emergencyContactName: string;

  @Field()
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'emergencyContactPhone must be a valid phone number',
  })
  @MinLength(7)
  @MaxLength(20)
  emergencyContactPhone: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  emergencyContactRelationship?: string;
}

@InputType()
export class UpdatePatientInput {
  @Field({ nullable: true })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsOptional()
  firstName?: string;

  @Field({ nullable: true })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsOptional()
  lastName?: string;

  @Field({ nullable: true })
  @IsEmail()
  @IsOptional()
  email?: string;

  @Field({ nullable: true })
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'phone must be a valid phone number',
  })
  @MinLength(7)
  @MaxLength(20)
  @IsOptional()
  phone?: string;

  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @IsIn(['Male', 'Female', 'Other', 'Prefer not to say'])
  gender?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  address?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  allergies?: string;

  @Field({ nullable: true })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @IsOptional()
  emergencyContactName?: string;

  @Field({ nullable: true })
  @IsString()
  @Matches(PHONE_PATTERN, {
    message: 'emergencyContactPhone must be a valid phone number',
  })
  @MinLength(7)
  @MaxLength(20)
  @IsOptional()
  emergencyContactPhone?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  emergencyContactRelationship?: string;
}

@InputType()
export class PatientFilterInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  search?: string;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
