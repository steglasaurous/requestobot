import {
  Component,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import { WindowWithElectron } from '../../models/window.global';
import { ButtonPrimaryComponent } from '../../components/button-primary/button-primary.component';
import { Store } from '@ngrx/store';
import { AuthActions } from '../../state/auth/auth.actions';
import { selectAuth } from '../../state/auth/auth.selectors';
import {
  AuthState,
  initialState,
  LoginProcessState,
} from '../../state/auth/auth.reducer';
import { ToastrService } from 'ngx-toastr';

import { Subscription } from 'rxjs';

declare let window: WindowWithElectron;

@Component({
  selector: 'app-login',
  imports: [ButtonPrimaryComponent],
  providers: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit, OnDestroy {
  auth$ = this.store.select(selectAuth);
  auth: AuthState = initialState;
  private subscriptions: Subscription[] = [];
  private openedVerificationUri = '';

  constructor(
    private store: Store,
    private toastr: ToastrService,
  ) {}

  ngOnInit() {
    this.subscriptions.push(
      this.auth$.subscribe((auth) => {
        this.auth = auth;
        if (auth.loginProcessState === LoginProcessState.Fail) {
          this.toastr.error('Please try again.', 'Login Failed');
        }
        if (
          auth.verificationUri &&
          auth.verificationUri !== this.openedVerificationUri
        ) {
          this.openedVerificationUri = auth.verificationUri;
          this.openVerificationUri(auth.verificationUri);
        }
      }),
    );
  }

  ngOnDestroy() {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
    this.subscriptions = [];
  }

  startLogin() {
    this.openedVerificationUri = '';
    this.store.dispatch(AuthActions.startDeviceLogin());
  }

  openVerificationUri(uri: string) {
    if (window.settings?.openTwitchLogin) {
      window.settings.openTwitchLogin(uri);
    } else {
      window.open(uri, '_blank');
    }
  }

  protected readonly LoginProcessState = LoginProcessState;
}
