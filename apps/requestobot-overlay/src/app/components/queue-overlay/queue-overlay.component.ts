import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { Store } from '@ngrx/store';
import { SongRequestDto } from '@requestobot/util-dto';
import { selectSongRequestQueue } from '../../+state/song-requests/song-requests.selector';

@Component({
  selector: 'app-queue-overlay',
  imports: [],
  standalone: true,
  templateUrl: './queue-overlay.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './queue-overlay.component.css',
})
export class QueueOverlayComponent implements OnInit {
  @Input()
  overlayType = '';

  songRequests: SongRequestDto[] = [];
  songRequests$ = this.store.select(selectSongRequestQueue);
  constructor(private store: Store) {}

  ngOnInit() {
    this.songRequests$.subscribe((songRequests) => {
      console.log('songRequests are updated');
      this.songRequests = songRequests;
    });
  }
}
