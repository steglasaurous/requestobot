import { ComponentFixture, TestBed } from '@angular/core/testing';

import { clientTestProviders } from '../../testing/test-providers';
import { LocalSongStatusComponent } from './local-song-status.component';

describe('LocalSongStatusComponent', () => {
  let component: LocalSongStatusComponent;
  let fixture: ComponentFixture<LocalSongStatusComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LocalSongStatusComponent],
      providers: clientTestProviders,
    }).compileComponents();

    fixture = TestBed.createComponent(LocalSongStatusComponent);
    component = fixture.componentInstance;
    component.song = {
      id: 1,
      songHash: 'abc123',
      title: 'Test Song',
      artist: 'Test Artist',
      mapper: 'Test Mapper',
      gameName: 'synth_riders',
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
