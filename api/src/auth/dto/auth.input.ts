import { InputType, Field } from '@nestjs/graphql';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

@InputType()
export class LoginInput {
  @Field()
  @IsEmail()
  email: string;

  @Field()
  @IsString()
  @MinLength(8)
  password: string;
}

@InputType()
export class RefreshInput {
  @Field({ nullable: true, description: 'Refresh token from the request body. Falls back to the refresh_token httpOnly cookie when omitted.' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  refreshToken?: string;
}

@InputType()
export class ChangeMyPasswordInput {
  @Field()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword: string;

  @Field()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one number',
  })
  newPassword: string;
}
