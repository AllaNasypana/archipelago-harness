// Contract (US-00-02-api, ADR-006): rule decisions read the time from here, never from `new Date()`.

export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
