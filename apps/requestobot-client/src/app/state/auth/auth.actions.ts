import { createActionGroup, emptyProps, props } from '@ngrx/store';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    Logout: emptyProps(),
    'Start Device Login': emptyProps(),
    'Device Login Started': props<{
      loginId: string;
      userCode: string;
      verificationUri: string;
      interval: number;
    }>(),
    'Login Success': props<{ username: string }>(),
    'Login Fail': emptyProps(),
    'Check Auth': emptyProps(),
    'Not Authenticated': emptyProps(),
    Authenticated: emptyProps(),
    'Refresh Auth': emptyProps(),
    'Connection Failure': emptyProps(),
  },
});
