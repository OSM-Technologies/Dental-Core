import { InputType, Field, ID } from '@nestjs/graphql';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

@InputType()
export class DashboardFilterInput {
  @Field()
  @IsDateString()
  startDate: string;

  @Field()
  @IsDateString()
  endDate: string;

  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  professionalId?: string;
}
