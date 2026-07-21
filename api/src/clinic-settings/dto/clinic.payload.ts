import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class ClinicPayload {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  address?: string;

  @Field({ nullable: true })
  city?: string;

  @Field({ nullable: true })
  state?: string;

  @Field({ nullable: true })
  zipCode?: string;

  @Field({ nullable: true })
  phone?: string;

  @Field({ nullable: true })
  email?: string;

  @Field({ nullable: true })
  website?: string;

  @Field({ nullable: true })
  logoUrl?: string;

  @Field()
  timezone: string;

  @Field()
  smsEnabled: boolean;

  @Field()
  autoSyncEnabled: boolean;

  @Field()
  theme: string;

  @Field()
  isActive: boolean;

  @Field(() => [BusinessHoursPayload])
  businessHours: BusinessHoursPayload[];

  @Field(() => [StaffMemberPayload])
  staffMembers: StaffMemberPayload[];
}

@ObjectType()
export class BusinessHoursPayload {
  @Field(() => ID)
  id: string;

  @Field(() => Int)
  dayOfWeek: number;

  @Field()
  openTime: string;

  @Field()
  closeTime: string;

  @Field()
  isClosed: boolean;
}

@ObjectType()
export class StaffMemberPayload {
  @Field(() => ID)
  id: string;

  @Field()
  role: string;

  @Field()
  isActive: boolean;

  @Field()
  userId: string;

  @Field()
  userName: string;

  @Field()
  userEmail: string;
}
