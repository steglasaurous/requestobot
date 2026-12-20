import { TestBed } from '@angular/core/testing';

import { RequestobotApiService } from './requestobot-api.service';

describe('RequestobotApiService', () => {
  let service: RequestobotApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RequestobotApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
