import { Injectable, NgZone } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { RequestobotApiService } from '../../services/requestobot-api.service';
import { Router } from '@angular/router';
import { SettingsService } from '../../services/settings.service';
import {
  delay,
  EMPTY,
  exhaustMap,
  from,
  map,
  of,
  switchMap,
  takeUntil,
  takeWhile,
  timer,
} from 'rxjs';
import { SettingName } from '@requestobot/util-client-common';
import { AuthActions } from './auth.actions';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import log from 'electron-log/renderer';
import { ChannelActions } from '../channel/channel.actions';
import { SongRequestsActions } from '../song-requests/song-requests.actions';
import { WebsocketActions } from '../websocket/websocket.actions';

@Injectable()
export class AuthEffects {
  // Note this doesn't accommodate for error states.  Need to figure out how exactly to do
  // that with effects/observables..

  startDeviceLogin$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.startDeviceLogin),
      exhaustMap(() =>
        this.requestobotApiService.startTwitchDeviceLogin().pipe(
          map((result) =>
            AuthActions.deviceLoginStarted({
              loginId: result.loginId,
              userCode: result.userCode,
              verificationUri: result.verificationUri,
              interval: result.interval,
            }),
          ),
          catchError((err: HttpErrorResponse) => {
            log.warn(
              'API Error while starting Twitch device login:',
              err.message,
            );
            return of(AuthActions.loginFail());
          }),
        ),
      ),
    ),
  );

  pollDeviceLogin$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.deviceLoginStarted),
      switchMap(({ loginId, interval }) =>
        timer(interval * 1000, interval * 1000).pipe(
          exhaustMap(() =>
            this.requestobotApiService.pollTwitchDeviceLogin(loginId).pipe(
              catchError((err: HttpErrorResponse) => {
                log.warn(
                  'API Error while polling Twitch device login:',
                  err.message,
                );
                return of({ status: 'failed' as const });
              }),
            ),
          ),
          takeWhile((result) => result.status === 'pending', true),
          switchMap((result) => {
            if (result.status === 'pending') {
              return EMPTY;
            }

            if (result.status === 'OK' && result.username) {
              const username = result.username;
              return from(
                this.settingsService.setValue('username', username),
              ).pipe(map(() => AuthActions.loginSuccess({ username })));
            }

            return of(AuthActions.loginFail());
          }),
          takeUntil(
            this.actions$.pipe(
              ofType(AuthActions.logout, AuthActions.startDeviceLogin),
            ),
          ),
        ),
      ),
    ),
  );

  loginSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loginSuccess),
        map(async ({ username }) => {
          this.zone.run(() => {
            this.router.navigate(['']);
          });
        }),
      ),
    { dispatch: false },
  );

  logout$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.logout),
        exhaustMap(async () => {
          await this.settingsService.deleteValue(SettingName.username);

          // NOTE: JWT and JWTRefresh won't delete the cookies if using the web client outside of electron.
          await this.settingsService.deleteValue(SettingName.JWT);
          await this.settingsService.deleteValue(SettingName.JWTRefresh);
          this.requestobotApiService.logout().subscribe(async () => {
            log.debug('API logged out');
            // This clears all the various stores, resetting back to initial state.
            this.store.dispatch(AuthActions.notAuthenticated());
            this.store.dispatch(ChannelActions.logout());
            this.store.dispatch(SongRequestsActions.logout());
            this.store.dispatch(WebsocketActions.disable());

            await this.router.navigate(['login']);
          });

          return EMPTY;
        }),
      ),
    { dispatch: false },
  );

  // FIXME: There's a case in a regular browser where logout does NOT destroy cookies,
  //   so this check can erroniously indicate the user is authenticated when they're not.
  //   Should add a server call to logout the user and clear cookies it set.
  checkAuth$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.checkAuth),
      exhaustMap(() =>
        this.requestobotApiService.checkAuth().pipe(
          map((status) => {
            if (status.status == 'OK') {
              return AuthActions.authenticated();
            }

            return AuthActions.refreshAuth();
          }),
          catchError((err: HttpErrorResponse) => {
            if (err.status === 401 || err.status === 403) {
              log.debug('got a 401/403 while checking auth');
              // Attempt a refresh.  If that fails, then we're 100% not authenticated.
              return of(AuthActions.refreshAuth());
            }

            log.debug('Got a generic error while checking auth', {
              message: err.message,
              status: err.status,
            });

            // Any other error is either a server-side problem or connection issue.
            return of(AuthActions.connectionFailure());
          }),
        ),
      ),
    ),
  );

  retryAuth$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.connectionFailure),
      delay(5000),
      exhaustMap(() => of(AuthActions.checkAuth())),
    ),
  );

  refreshAuth$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.refreshAuth),
      exhaustMap(() =>
        this.requestobotApiService.refreshJwt().pipe(
          map((status) => {
            log.debug('Refresh token processed successfully');
            if (status.status == 'OK') {
              return AuthActions.authenticated();
            }
            return AuthActions.notAuthenticated();
          }),
          catchError((err: HttpErrorResponse) => {
            log.debug(`Refresh token failed to process`, {
              message: err.message,
              status: err.status,
            });
            return of(AuthActions.logout());
          }),
        ),
      ),
    ),
  );

  constructor(
    private actions$: Actions,
    private store: Store,
    private requestobotApiService: RequestobotApiService,
    private router: Router,
    private settingsService: SettingsService,
    private zone: NgZone,
  ) {}
}
