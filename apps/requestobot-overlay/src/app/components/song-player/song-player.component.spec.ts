import { ComponentFixture, TestBed } from '@angular/core/testing';
import { overlayTestProviders } from '../../testing/test-providers';
import { SongPlayerComponent } from './song-player.component';

describe('SongPlayerComponent', () => {
  let component: SongPlayerComponent;
  let fixture: ComponentFixture<SongPlayerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SongPlayerComponent],
      providers: overlayTestProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(SongPlayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
