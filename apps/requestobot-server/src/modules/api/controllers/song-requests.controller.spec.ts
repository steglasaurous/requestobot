import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SongRequestsController } from './song-requests.controller';
import { SongRequestService } from '../../song-request/services/song-request.service';
import { Channel } from '../../data-store/entities/channel.entity';
import { getGenericNestMock, getMockChannel } from '../../../../test/helpers';
import { SongRequest } from '../../data-store/entities/song-request.entity';
import { DtoMappingService } from '../../data-store/services/dto-mapping.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

describe('SongRequestsController', () => {
  let controller: SongRequestsController;
  const channelRepository = {
    findOneBy: jest.fn(),
  };
  let songRequestService: {
    getAllRequests: jest.Mock;
    getNextRequest: jest.Mock;
    swapOrder: jest.Mock;
    getRequestById: jest.Mock;
    removeRequest: jest.Mock;
    setRequestActive: jest.Mock;
    clearAllRequests: jest.Mock;
  };

  const ownerUser = {
    username: 'owner',
    displayName: 'owner',
    sub: 11,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SongRequestsController],
    })
      .useMocker((token) => {
        if (token === getRepositoryToken(Channel)) {
          return channelRepository;
        }
        return getGenericNestMock(token);
      })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(SongRequestsController);
    songRequestService = module.get(SongRequestService);
    const dtoMappingService = module.get(DtoMappingService);
    dtoMappingService.songRequestToDto = jest.fn(
      (songRequest) => songRequest as any
    );
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('returns the queue without advancing it', async () => {
    const channel = getMockChannel();
    channel.id = 3;
    channelRepository.findOneBy.mockResolvedValue(channel);
    songRequestService.getAllRequests.mockResolvedValue([]);

    await controller.getSongRequestQueue(3);

    expect(songRequestService.getNextRequest).not.toHaveBeenCalled();
    expect(songRequestService.getAllRequests).toHaveBeenCalledWith(channel);
  });

  it('rejects next-song when the caller is not the channel owner', async () => {
    const channel = getMockChannel();
    channel.id = 3;
    channel.ownerUserId = 11;
    channelRepository.findOneBy.mockResolvedValue(channel);

    await expect(
      controller.nextSong(3, {
        user: { username: 'owner', displayName: 'owner', sub: 99 },
      } as any)
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(songRequestService.getNextRequest).not.toHaveBeenCalled();
  });

  it('advances the queue for the channel owner', async () => {
    const channel = getMockChannel();
    channel.id = 3;
    channel.ownerUserId = 11;
    channelRepository.findOneBy.mockResolvedValue(channel);
    songRequestService.getNextRequest.mockResolvedValue(null);

    await controller.nextSong(3, { user: ownerUser } as any);

    expect(songRequestService.getNextRequest).toHaveBeenCalledWith(channel);
  });

  it('does not swap requests that belong to a different channel', async () => {
    const channel = getMockChannel();
    channel.id = 3;
    channel.ownerUserId = 11;
    channelRepository.findOneBy.mockResolvedValue(channel);

    const foreignRequest = new SongRequest();
    foreignRequest.id = 1;
    foreignRequest.channel = getMockChannel();
    foreignRequest.channel.id = 99;
    songRequestService.getRequestById.mockResolvedValue(foreignRequest);

    await expect(
      controller.swapOrder(
        3,
        1,
        { songRequestId: 2 },
        { user: ownerUser } as any
      )
    ).rejects.toThrow('Song request does not exist');
    expect(songRequestService.swapOrder).not.toHaveBeenCalled();
  });

  it('lets the original requester delete their own request', async () => {
    const channel = getMockChannel();
    channel.id = 3;
    channel.ownerUserId = 11;

    const songRequest = new SongRequest();
    songRequest.id = 5;
    songRequest.requesterName = 'viewer';
    songRequest.channel = channel;
    songRequestService.getRequestById.mockResolvedValue(songRequest);

    await controller.deleteSongRequest('3', 5, {
      user: { username: 'viewer', displayName: 'viewer', sub: 22 },
    } as any);

    expect(songRequestService.removeRequest).toHaveBeenCalledWith(songRequest);
  });
});
