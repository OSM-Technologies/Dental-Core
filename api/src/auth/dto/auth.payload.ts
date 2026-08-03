import { ObjectType, Field, ID, HideField } from '@nestjs/graphql';

@ObjectType()
export class UserPayload {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field(() => [String])
  roles: string[];

  @Field(() => [String])
  permissions: string[];

  @Field(() => String, { nullable: true, description: 'Clinic the user belongs to (null for platform-level users).' })
  clinicId?: string | null;
}

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken: string;

  @HideField()
  refreshToken: string;

  @Field(() => UserPayload)
  user: UserPayload;

  @Field({ nullable: true, description: 'True when the user must change their password on next login.' })
  mustChangePassword?: boolean;
}

@ObjectType()
export class LogoutResponse {
  @Field()
  success: boolean;
}
