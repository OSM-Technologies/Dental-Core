import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class StaffPayload {
  @Field(() => ID)
  id: string;

  @Field()
  userId: string;

  @Field()
  userName: string;

  @Field()
  userEmail: string;

  @Field()
  role: string;

  @Field({ nullable: true })
  specialty?: string;

  @Field()
  status: string;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
