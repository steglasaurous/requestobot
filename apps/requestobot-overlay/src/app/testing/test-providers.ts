import { Provider } from '@angular/core';
import { provideStore } from '@ngrx/store';
import { websocketReducer } from '@requestobot/util-requestobot-websocket';
import { songPlayerReducer } from '../+state/song-player/song-player.reducer';
import { songRequestsReducer } from '../+state/song-requests/song-requests.reducer';

export const overlayTestProviders: Provider[] = [
  provideStore({
    websocket: websocketReducer,
    songPlayer: songPlayerReducer,
    songRequests: songRequestsReducer,
  }),
];
