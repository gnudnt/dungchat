

import { IsNumber, IsNotEmpty } from 'class-validator';

export class CreateConnectionRequestDto {
 
  @IsNumber()
  @IsNotEmpty()
  senderId: number;
  @IsNumber()
  @IsNotEmpty()
  receiverId: number;
}