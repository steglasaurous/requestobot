import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { getJwt } from '../../support/get-jwt';

describe('SongRequests controller (e2e)', () => {
  const axiosInstance: AxiosInstance = axios.create({
    baseURL: `http://localhost:${process.env.PORT}`,
    withCredentials: true,
    responseType: 'json',
  });

  const getChannelId = async (channelName: string): Promise<number> => {
    const response = await axiosInstance.get(
      `/api/channels/test-external/${channelName}`
    );
    return response.data.id;
  };

  it('should set a song request as active', async () => {
    const channelName = 'channelwithrequests';
    const jwt = getJwt(channelName);
    const channelId = await getChannelId(channelName);

    const response = await axiosInstance.put(
      `/api/channels/${channelId}/song-requests/1`,
      { songRequestId: 1, isActive: true },
      {
        headers: {
          Cookie: `jwt=${jwt}`,
        },
      }
    );

    expect(response.status).toEqual(200);
    expect(response.data.id).toEqual(1);
    expect(response.data.isActive).toBeTruthy();

    const requestListResponse: AxiosResponse = await axiosInstance.get(
      `/api/channels/${channelId}/song-requests`
    );

    expect(requestListResponse.data.length).toEqual(2);
    expect(requestListResponse.data[0].isActive).toBeTruthy();
    expect(requestListResponse.data[1].isActive).toBeFalsy();
  }, 15000);

  it('should delete a song request for a broadcaster', async () => {
    const channelName = 'channelwithrequests';
    const jwt = getJwt(channelName);
    const channelId = await getChannelId(channelName);

    const response = await axiosInstance.delete(
      `/api/channels/${channelId}/song-requests/1`,
      {
        headers: {
          Cookie: `jwt=${jwt}`,
        },
      }
    );

    expect(response.status).toEqual(200);

    const requestListResponse: AxiosResponse = await axiosInstance.get(
      `/api/channels/${channelId}/song-requests`
    );

    expect(requestListResponse.data.length).toEqual(1);
    expect(requestListResponse.data[0].id).not.toEqual(1);
  });

  it.todo('should return a 401 if no JWT is present in cookies');
  it.todo('should return a 403 if the user is not the owner of the channel');
  it.todo('should return a 400 if the song request id does not exist');
  it.todo(
    'should return a 403 if the user is not the owner of the channel AND is not the original requester of the song request'
  );
  it.todo('should delete the request if the user is the original requester of the song');
});
