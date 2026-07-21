import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class PatientPayload {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field({ nullable: true })
  email?: string;

  @Field()
  phone: string;

  @Field()
  dateOfBirth: Date;

  @Field({ nullable: true })
  gender?: string;

  @Field({ nullable: true })
  address?: string;

  @Field({ nullable: true })
  allergies?: string;

  @Field()
  emergencyContactName: string;

  @Field()
  emergencyContactPhone: string;

  @Field({ nullable: true })
  emergencyContactRelationship?: string;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class PatientPagePayload {
  @Field(() => [PatientPayload])
  items: PatientPayload[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  skip: number;

  @Field(() => Int)
  take: number;
}
