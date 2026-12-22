import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Req,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { SongRequestService } from '../../song-request/services/song-request.service';
import { Repository } from 'typeorm';
import { Channel } from '../../data-store/entities/channel.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DtoMappingService } from '../../data-store/services/dto-mapping.service';
import { SongRequestDto } from '@requestobot/util-dto';
import { SwapOrderDto } from '../dto/swap-order.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { SongRequestDto as SongRequestDtoClass } from '../dto/song-request.dto';
import { I18nService } from 'nestjs-i18n';
import {
  ChatManagerService,
  MessageFormatterService,
} from '@steglasaurous/chat';
import { assertChannelOwner, isChannelOwner } from '../channel-ownership';
import { SongRequest } from '../../data-store/entities/song-request.entity';
import { UserJwt } from '../../auth/models/user-jwt';

@Controller('api/channels/:channelId/song-requests')
export class SongRequestsController {
  constructor(
    private songRequestService: SongRequestService,
    @InjectRepository(Channel) private channelRepository: Repository<Channel>,
    private dtoMappingService: DtoMappingService,
    private chatManager: ChatManagerService,
    private i18n: I18nService,
    private messageFormatterService: MessageFormatterService
  ) {}

  @ApiOperation({
    description: 'Retrieves the request queue for the given channel',
    tags: ['Request Queue'],
  })
  @ApiParam({
    name: 'channelId',
    description: 'The channelId to work with (see GET /api/channels)',
  })
  @ApiOkResponse({ type: [SongRequestDtoClass] })
  @Get()
  async getSongRequestQueue(
    @Param('channelId') channelId: number
  ): Promise<SongRequestDto[]> {
    const channel = await this.channelRepository.findOneBy({
      id: channelId,
    });

    if (!channel) {
      throw new BadRequestException('ChannelName does not exist');
    }

    const songRequests = await this.songRequestService.getAllRequests(channel);

    return songRequests.map((songRequest) => {
      return this.dtoMappingService.songRequestToDto(songRequest);
    });
  }

  @ApiCookieAuth()
  @ApiBody({ type: SwapOrderDto })
  @ApiOperation({
    description:
      'Swap requestOrder between the songRequestId in the URL with the songRequestId in the body',
    tags: ['Request Queue'],
  })
  @ApiOkResponse({ type: 'boolean' })
  @UseGuards(JwtAuthGuard)
  @Put('/:songRequestId/swapOrder')
  async swapOrder(
    @Param('channelId') channelId: number,
    @Param('songRequestId') songRequestId: number,
    @Body() swapOrderDto: SwapOrderDto,
    @Req() request: Request
  ) {
    if (!request['user']) {
      throw new UnauthorizedException('Login required.');
    }
    const channel = await this.channelRepository.findOneBy({ id: channelId });
    if (!channel) {
      throw new UnprocessableEntityException('Invalid channel id');
    }

    assertChannelOwner(channel, request['user']);

    const sourceSongRequest = await this.getSongRequestForChannel(
      songRequestId,
      channelId
    );
    const destinationSongRequest = await this.getSongRequestForChannel(
      swapOrderDto.songRequestId,
      channelId
    );
    if (!sourceSongRequest || !destinationSongRequest) {
      throw new BadRequestException('Song request does not exist');
    }

    await this.songRequestService.swapOrder(
      songRequestId,
      swapOrderDto.songRequestId,
      Number(channelId)
    );

    return true;
  }

  @ApiCookieAuth()
  @ApiOperation({
    description:
      'Advances the queue by setting the currently active song to done (if available) and marking the next song as active',
    tags: ['Request Queue'],
  })
  @ApiOkResponse({ type: 'boolean' })
  @UseGuards(JwtAuthGuard)
  @Put('next-song')
  async nextSong(
    @Param('channelId') channelId: number,
    @Req() request: Request
  ) {
    if (!request['user']) {
      throw new UnauthorizedException('Login required.');
    }

    const channel = await this.channelRepository.findOneBy({ id: channelId });
    if (!channel) {
      throw new UnprocessableEntityException('Invalid channel id');
    }

    assertChannelOwner(channel, request['user']);

    const nextRequest = await this.songRequestService.getNextRequest(channel);
    if (nextRequest) {
      await this.chatManager
        .getChatClientForChatServiceName(channel.chatServiceName)
        .sendMessage(
          channel.channelName,
          this.messageFormatterService.formatMessage(
            this.i18n.t('chat.NextRequest', {
              lang: channel.lang,
              args: {
                title: nextRequest.song.title,
                artist: nextRequest.song.artist,
                mapper: nextRequest.song.mapper,
                requesterName: nextRequest.requesterName,
              },
            })
          )
        );

      return this.dtoMappingService.songRequestToDto(nextRequest);
    }

    return;
  }

  @ApiCookieAuth()
  @ApiOperation({
    description:
      'Modify a song request.  Note that only isActive is modifiable at this time.',
    tags: ['Request Queue'],
  })
  @ApiBody({ type: SongRequestDtoClass })
  @UseGuards(JwtAuthGuard)
  @Put(`/:songRequestId`)
  async updateSongRequest(
    @Param('channelId') channelId: string,
    @Param('songRequestId') songRequestId: number,
    @Body() songRequestDto: SongRequestDtoClass,
    @Req() request: Request
  ): Promise<SongRequestDtoClass> {
    if (!request['user']) {
      throw new UnauthorizedException('Login required.');
    }
    const songRequest = await this.getSongRequestForChannel(
      songRequestId,
      channelId
    );
    if (!songRequest) {
      throw new BadRequestException('Song request does not exist');
    }

    if (!this.canMutateSongRequest(songRequest, request['user'])) {
      throw new UnauthorizedException(
        'User is not the broadcaster nor the original requester of this request.'
      );
    }

    // Modifiable fields:
    // - isActive
    // Might open up more later, for now this is all we need for the current implementation.

    if (songRequestDto.isActive == true) {
      await this.songRequestService.setRequestActive(songRequest);
      await this.chatManager
        .getChatClientForChatServiceName(songRequest.channel.chatServiceName)
        .sendMessage(
          songRequest.channel.channelName,
          this.i18n.t('chat.NextRequest', {
            lang: songRequest.channel.lang,
            args: {
              title: songRequest.song.title,
              artist: songRequest.song.artist,
              mapper: songRequest.song.mapper,
              requesterName: songRequest.requesterName,
            },
          })
        );
    }

    return this.dtoMappingService.songRequestToDto(songRequest);
  }

  @ApiCookieAuth()
  @ApiOperation({
    description:
      'Remove a song request.  Must either be a broadcaster or mod of the channel it belongs to, or be the original requester of this request.',
    tags: ['Request Queue'],
  })
  @ApiNoContentResponse()
  @UseGuards(JwtAuthGuard)
  @Delete(`/:songRequestId`)
  async deleteSongRequest(
    @Param('channelId') id: string,
    @Param('songRequestId') songRequestId: number,
    @Req() request: Request
  ) {
    if (!request['user']) {
      throw new UnauthorizedException('Login required.');
    }
    const songRequest = await this.getSongRequestForChannel(songRequestId, id);
    if (!songRequest) {
      throw new BadRequestException('Song request does not exist');
    }

    if (!this.canMutateSongRequest(songRequest, request['user'])) {
      throw new UnauthorizedException(
        'User is not the broadcaster nor the original requester of this request.'
      );
    }

    // IF we made it here, we're good to go.
    await this.songRequestService.removeRequest(songRequest);
  }

  @ApiCookieAuth()
  @ApiOperation({
    description: 'Clears the entire request queue.',
    tags: ['Request Queue'],
  })
  @ApiNoContentResponse()
  @UseGuards(JwtAuthGuard)
  @Delete()
  async clearQueue(
    @Param('channelId') channelId: number,
    @Req() request: Request
  ) {
    if (!request['user']) {
      throw new UnauthorizedException('Login required.');
    }
    const channel = await this.channelRepository.findOneBy({ id: channelId });
    if (!channel) {
      throw new UnprocessableEntityException('Invalid channel id');
    }

    assertChannelOwner(channel, request['user']);

    // We're the owner, so we're good.
    await this.songRequestService.clearAllRequests(channel);
  }

  private async getSongRequestForChannel(
    songRequestId: number,
    channelId: number | string
  ): Promise<SongRequest | null> {
    const songRequest = await this.songRequestService.getRequestById(
      songRequestId
    );
    if (!songRequest || songRequest.channel.id !== Number(channelId)) {
      return null;
    }

    return songRequest;
  }

  private canMutateSongRequest(
    songRequest: SongRequest,
    user: UserJwt
  ): boolean {
    return (
      isChannelOwner(songRequest.channel, user) ||
      user.username === songRequest.requesterName
    );
  }
}
