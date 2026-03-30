import { ROLES } from '@common/constants/constants';
import { Roles } from '@common/decorators/roles.decorator';
import { QueryDto } from '@common/dto/query.dto';
import { RolesGuard } from '@common/guards/roles.guard';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { UsersService } from './users.service';
import { AuthUser } from 'src/types/authUser.type';
import { FileInterceptor } from '@nestjs/platform-express';
import { profileMulterOptions } from '@modules/files/multer.config';

@ApiBearerAuth()
@ApiTags('Users')
@Controller({
  path: 'users',
  version: '1',
})
export class UsersController {
  constructor(private userService: UsersService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @Get()
  getUsers(@Req() req: Request, @Query() query: QueryDto) {
    return this.userService.findAll(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN, ROLES.USER)
  @Get('profile')
  getProfile(@Req() req: Request) {
    const user = req.user as AuthUser;
    return this.userService.findByEmail(user.email);
  }

  @UseGuards(JwtAuthGuard)
  @Post('profile-image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', profileMulterOptions))
  async uploadProfileImage(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const user = req.user as AuthUser;
    await this.userService.updateProfileImage(user.userId, file.filename);
    return {
      message: 'Profile image uploaded successfully',
    };
  }
}
