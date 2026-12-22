declare const __BUILD_VERSION__: string;

export const environment = {
  production: false,
  version: __BUILD_VERSION__,
  queuebotApiBaseUrl: 'http://localhost:3000',
  websocketUrl: 'ws://localhost:3000',
};

// export const environment = {
//   production: true,
//   version: __BUILD_VERSION__,
//   queuebotApiBaseUrl: 'https://requestobot.steglasaurous.com',
//   websocketUrl: 'wss://requestobot.steglasaurous.com',
// };
