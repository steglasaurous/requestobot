import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'app-button-primary',
    imports: [],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './button-primary.component.html'
})
export class ButtonPrimaryComponent {
  @Input()
  disabled: boolean = false;

  @Input()
  type: 'submit' | 'reset' | 'button' = 'button';
}
