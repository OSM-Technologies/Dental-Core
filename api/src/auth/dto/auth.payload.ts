import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken: string;

  @Field()
  refreshToken: string;

  @Field(() => UserPayload)
  user: UserPayload;
}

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
}

@ObjectType()
export class LogoutResponse {
  @Field()
  success: boolean;
}
