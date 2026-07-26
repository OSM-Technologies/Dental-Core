import { Field, ID, InputType } from '@nestjs/graphql';
import { IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

@InputType()
export class AuditLogFilterInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  search?: string;

  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  userId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(80)
  action?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(80)
  resourceType?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  resourceId?: string;

  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  fromDate?: string;

  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  toDate?: string;
}
