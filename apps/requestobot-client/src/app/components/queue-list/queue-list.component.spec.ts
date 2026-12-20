import { ComponentFixture, TestBed } from '@angular/core/testing';

import { clientTestProviders } from '../../testing/test-providers';
import { QueueListComponent } from './queue-list.component';

describe('QueueListComponent', () => {
  let component: QueueListComponent;
  let fixture: ComponentFixture<QueueListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QueueListComponent],
      providers: clientTestProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(QueueListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
