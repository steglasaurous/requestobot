import { TestBed } from '@angular/core/testing';

import { clientTestProviders } from '../testing/test-providers';
import { RequestobotApiService } from './requestobot-api.service';

describe('RequestobotApiService', () => {
  let service: RequestobotApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: clientTestProviders,
    });
    service = TestBed.inject(RequestobotApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
