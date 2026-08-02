import { InputType, Field } from '@nestjs/graphql';
import { IsDateString } from 'class-validator';

@InputType()
export class ReportFilterInput {
  @Field()
  @IsDateString()
  startDate: string;

  @Field()
  @IsDateString()
  endDate: string;
}
