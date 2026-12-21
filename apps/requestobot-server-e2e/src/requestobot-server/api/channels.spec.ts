import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { getJwt } from '../../support/get-jwt';
import WebSocket from 'ws';

describe('Channels controller (e2e)', () => {
  let chatClient: WebSocket;
  let axiosInstance: AxiosInstance;

  beforeAll((done) => {
    axiosInstance = axios.create({
      baseURL: `http://localhost:${process.env.PORT}`,
      withCredentials: true,
      responseType: 'json',
    });

    chatClient = new WebSocket('ws://localhost:3030');
    chatClient.on('open', () => {
      console.log('Chat client connected to test chat server');
      done();
    });
  });

  afterAll(() => {
    chatClient.close();
  });

  it('should create a channel for a broadcaster', async () => {
    const channelName = 'newChannel';
    const jwt = getJwt(channelName);

    const response: AxiosResponse = await axiosInstance.post(
      `/api/channels`,
      {
        channelName: channelName,
        chatServiceName: 'test-external',
        inChannel: true,
        enabled: true,
        queueOpen: true,
      },
      {
        headers: {
          Cookie: `jwt=${jwt}`,
        },
      }
    );

    expect(response.status).toBe(201);
    expect(response.data.id).toBeGreaterThan(0);
    expect(response.data.channelName).toBe(channelName);
  }, 20000);

  it('should not create a channel if the user does not own the channel', async () => {
    const jwt = getJwt('someguy');

    await expect(
      axiosInstance.post(
        `/api/channels`,
        {
          channelName: 'notMyChannel',
          chatServiceName: 'test-external',
          inChannel: true,
          enabled: true,
          queueOpen: true,
        },
        {
          headers: {
            Cookie: `jwt=${jwt}`,
          },
        }
      )
    ).rejects.toMatchObject({ response: { status: 400 } });
  });

  it('should not create a channel and return a 422 if the channel already exists', async () => {
    const jwt = getJwt('channelactive');

    await expect(
      axiosInstance.post(
        `/api/channels`,
        {
          channelName: 'channelactive',
          chatServiceName: 'test-external',
          inChannel: true,
          enabled: true,
          queueOpen: true,
        },
        {
          headers: {
            Cookie: `jwt=${jwt}`,
          },
        }
      )
    ).rejects.toMatchObject({ response: { status: 422 } });
  });

  it.todo('should return a 422 if an invalid game is provided');
  it.todo('should create a channel but not join if inChannel is false');
  it.todo("should return a channel's details");
  it.todo('should return a 404 if a channel does not exist');
  it.todo('should trigger a channelJoin when setting inChannel to true');
  it.todo('should trigger a leaveChannel when setting inChannel to false');
  it.todo('should disable the bot when setting enabled to false');
  it.todo('should open the queue when queueOpen is set to true');
  it.todo('should close the queue when queueOpen is set to false');
  it.todo('should change the game when game is defined');
  it.todo('should return a 404 if the channel does not exist');
});
