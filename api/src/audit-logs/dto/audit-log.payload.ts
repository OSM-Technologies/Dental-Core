import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';

@ObjectType()
export class AuditLogUserPayload {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field()
  email: string;

  @Field()
  status: string;
}

@ObjectType()
export class AuditLogPayload {
  @Field(() => ID)
  id: string;

  @Field(() => ID, { nullable: true })
  userId?: string;

  @Field()
  action: string;

  @Field({ nullable: true })
  resourceType?: string;

  @Field({ nullable: true })
  resourceId?: string;

  @Field({ nullable: true })
  ipAddress?: string;

  @Field({ nullable: true })
  userAgent?: string;

  @Field(() => GraphQLJSON, { nullable: true })
  metadata?: unknown;

  @Field()
  createdAt: Date;

  @Field(() => AuditLogUserPayload, { nullable: true })
  user?: AuditLogUserPayload | null;
}

@ObjectType()
export class AuditLogPagePayload {
  @Field(() => [AuditLogPayload])
  items: AuditLogPayload[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  skip: number;

  @Field(() => Int)
  take: number;
}
