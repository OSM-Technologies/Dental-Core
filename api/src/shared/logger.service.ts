import { LoggerService, Injectable } from '@nestjs/common';

@Injectable()
export class AppLogger implements LoggerService {
  private context = 'DentalCore';

  setContext(context: string) {
    this.context = context;
  }

  log(message: string, meta?: Record<string, unknown>) {
    this.emit('LOG', message, meta);
  }

  error(message: string, trace?: string, meta?: Record<string, unknown>) {
    this.emit('ERROR', message, meta, trace);
  }

  warn(message: string, meta?: Record<string, unknown>) {
    this.emit('WARN', message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV !== 'production') {
      this.emit('DEBUG', message, meta);
    }
  }

  private emit(level: string, message: string, meta?: Record<string, unknown>, trace?: string) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      context: this.context,
      message,
      ...(meta ? { meta: this.sanitize(meta) } : {}),
      ...(trace ? { trace: trace.split('\n').slice(0, 3).join(' | ') } : {}),
    };

    if (level === 'ERROR') {
      console.error(JSON.stringify(entry));
    } else {
      console.log(JSON.stringify(entry));
    }
  }

  private sanitize(meta: Record<string, unknown>): Record<string, unknown> {
    const safe: Record<string, unknown> = {};
    const sensitiveKeys = ['password', 'token', 'secret', 'authorization', 'cookie',
      'email', 'phone', 'patientname', 'diagnosis', 'allergen', 'condition',
      'medication', 'notes', 'firstname', 'lastname', 'address', 'dateofbirth'];
    for (const [key, value] of Object.entries(meta)) {
      if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
        safe[key] = '[REDACTED]';
      } else {
        safe[key] = value;
      }
    }
    return safe;
  }
}
