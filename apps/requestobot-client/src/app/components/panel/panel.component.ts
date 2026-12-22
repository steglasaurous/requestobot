import { Component, Input, ChangeDetectionStrategy } from '@angular/core';


@Component({
    selector: 'app-panel',
    imports: [],
    templateUrl: './panel.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './panel.component.css'
})
export class PanelComponent {
  @Input()
  title = '';
}
