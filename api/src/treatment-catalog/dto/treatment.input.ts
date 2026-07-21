import { InputType, Field, Float, Int } from '@nestjs/graphql';
import {
  IsString,
  IsNumber,
  IsInt,
  IsPositive,
  MinLength,
  Min,
  IsOptional,
} from 'class-validator';

@InputType()
export class CreateTreatmentInput {
  @Field()
  @IsString()
  @MinLength(2)
  name: string;

  @Field()
  @IsString()
  @MinLength(5)
  description: string;

  @Field(() => Float)
  @IsNumber()
  @IsPositive()
  price: number;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  estimatedDuration: number;
}

@InputType()
export class UpdateTreatmentInput {
  @Field({ nullable: true })
  @IsString()
  @MinLength(2)
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @MinLength(5)
  @IsOptional()
  description?: string;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  price?: number;

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(1)
  @IsOptional()
  estimatedDuration?: number;
}
