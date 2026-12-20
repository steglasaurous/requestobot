import { createReducer, on } from '@ngrx/store';
import { AuthActions } from './auth.actions';
import { AuthorizedState } from '../../models/authorized-state.enum';

export interface AuthState {
  username: string;
  loginProcessState: LoginProcessState;
  authState: AuthorizedState;
  userCode: string;
  verificationUri: string;
}
export enum LoginProcessState {
  Idle,
  Pending,
  Success,
  Fail,
}

export const initialState: AuthState = {
  username: '',
  loginProcessState: LoginProcessState.Idle,
  authState: AuthorizedState.Unknown,
  userCode: '',
  verificationUri: '',
};

export const authReducer = createReducer(
  initialState,
  on(AuthActions.startDeviceLogin, (state) => ({
    ...state,
    loginProcessState: LoginProcessState.Pending,
    userCode: '',
    verificationUri: '',
  })),
  on(
    AuthActions.deviceLoginStarted,
    (state, { userCode, verificationUri }) => ({
      ...state,
      loginProcessState: LoginProcessState.Pending,
      userCode,
      verificationUri,
    })
  ),
  on(AuthActions.loginSuccess, (state, { username }) => ({
    username,
    loginProcessState: LoginProcessState.Success,
    authState: AuthorizedState.Authenticated,
    userCode: '',
    verificationUri: '',
  })),
  on(AuthActions.loginFail, (state) => ({
    ...state,
    username: '',
    loginProcessState: LoginProcessState.Fail,
    authState: AuthorizedState.NotAuthenticated,
    userCode: '',
    verificationUri: '',
  })),
  on(AuthActions.logout, () => initialState),
  on(AuthActions.authenticated, (state) => ({
    ...state,
    authState: AuthorizedState.Authenticated,
  })),
  on(AuthActions.notAuthenticated, (state) => ({
    ...state,
    authState: AuthorizedState.NotAuthenticated,
  })),
  on(AuthActions.connectionFailure, (state) => ({
    ...state,
    authState: AuthorizedState.ConnectionFailure,
  }))
);
