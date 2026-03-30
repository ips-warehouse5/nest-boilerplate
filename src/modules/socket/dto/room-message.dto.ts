import { IsString, MaxLength, MinLength } from 'class-validator';

import { JoinRoomDto } from './join-room.dto';

export class RoomMessageDto extends JoinRoomDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message!: string;
}
