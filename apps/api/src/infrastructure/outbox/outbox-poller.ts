import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { describeError } from '../../common/error-description.js';
import { OutboxProcessor } from './outbox-processor.js';
import { OUTBOX_SETTINGS, type OutboxSettings } from './outbox-settings.js';

/** In-process poller: the next tick is scheduled only after the current one ends. */
@Injectable()
export class OutboxPoller implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(OutboxPoller.name);
  private timer: NodeJS.Timeout | undefined;
  private inFlight: Promise<void> | undefined;
  private stopped = false;

  constructor(
    private readonly processor: OutboxProcessor,
    @Inject(OUTBOX_SETTINGS) private readonly settings: OutboxSettings,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.inFlight;
  }

  private schedule(): void {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      this.inFlight = this.tick().finally(() => {
        this.inFlight = undefined;
        this.schedule();
      });
    }, this.settings.pollIntervalMs);
  }

  private async tick(): Promise<void> {
    try {
      await this.processor.processDueEvents();
    } catch (error) {
      this.logger.warn('outbox processing failed', describeError(error));
    }
  }
}
