import { provideHttpClient } from '@angular/common/http';
import { Provider } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideToastr } from 'ngx-toastr';
import { QUEUEBOT_API_BASE_URL, WEBSOCKET_URL } from '../app.config';
import { authReducer } from '../state/auth/auth.reducer';
import { channelReducer } from '../state/channel/channel.reducer';
import { gamesReducer } from '../state/games/games.reducer';
import { settingsReducer } from '../state/settings/settings.reducer';
import { songRequestsReducer } from '../state/song-requests/song-requests.reducer';
import { websocketReducer } from '../state/websocket/websocket.reducer';

export const clientTestProviders: Provider[] = [
  provideStore({
    channel: channelReducer,
    games: gamesReducer,
    auth: authReducer,
    settings: settingsReducer,
    songRequests: songRequestsReducer,
    websocket: websocketReducer,
  }),
  provideHttpClient(),
  provideRouter([]),
  provideToastr(),
  {
    provide: QUEUEBOT_API_BASE_URL,
    useValue: 'http://localhost:4000',
  },
  {
    provide: WEBSOCKET_URL,
    useValue: 'ws://localhost:4000',
  },
];
