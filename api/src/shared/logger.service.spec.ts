import { AppLogger } from './logger.service';

describe('AppLogger', () => {
  let logger: AppLogger;

  beforeEach(() => {
    logger = new AppLogger();
    jest.spyOn(console, 'log').mockImplementation(jest.fn());
    jest.spyOn(console, 'error').mockImplementation(jest.fn());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('log levels', () => {
    it('log() calls console.log', () => {
      logger.log('test message');
      expect(console.log).toHaveBeenCalledTimes(1);
      const callArg = (console.log as jest.Mock).mock.calls[0][0];
      const parsed = JSON.parse(callArg);
      expect(parsed.level).toBe('LOG');
      expect(parsed.message).toBe('test message');
    });

    it('error() calls console.error', () => {
      logger.error('error message');
      expect(console.error).toHaveBeenCalledTimes(1);
      const callArg = (console.error as jest.Mock).mock.calls[0][0];
      const parsed = JSON.parse(callArg);
      expect(parsed.level).toBe('ERROR');
      expect(parsed.message).toBe('error message');
    });

    it('warn() calls console.log', () => {
      logger.warn('warning message');
      expect(console.log).toHaveBeenCalledTimes(1);
      const callArg = (console.log as jest.Mock).mock.calls[0][0];
      const parsed = JSON.parse(callArg);
      expect(parsed.level).toBe('WARN');
      expect(parsed.message).toBe('warning message');
    });
  });

  describe('sanitize', () => {
    it('redacts password', () => {
      logger.log('test', { password: 'secret123' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.password).toBe('[REDACTED]');
    });

    it('redacts token', () => {
      logger.log('test', { token: 'bearer-token' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.token).toBe('[REDACTED]');
    });

    it('redacts secret', () => {
      logger.log('test', { secret: 'api-key' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.secret).toBe('[REDACTED]');
    });

    it('redacts authorization', () => {
      logger.log('test', { authorization: 'Bearer token' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.authorization).toBe('[REDACTED]');
    });

    it('redacts cookie', () => {
      logger.log('test', { cookie: 'session-id' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.cookie).toBe('[REDACTED]');
    });

    it('redacts email', () => {
      logger.log('test', { email: 'user@example.com' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.email).toBe('[REDACTED]');
    });

    it('redacts phone', () => {
      logger.log('test', { phone: '1234567890' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.phone).toBe('[REDACTED]');
    });

    it('redacts patientName (case insensitive)', () => {
      logger.log('test', { patientName: 'John Doe' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.patientName).toBe('[REDACTED]');
    });

    it('preserves non-sensitive fields', () => {
      logger.log('test', { context: 'auth', message: 'login succeeded' });
      const parsed = JSON.parse((console.log as jest.Mock).mock.calls[0][0]);
      expect(parsed.meta.context).toBe('auth');
      expect(parsed.meta.message).toBe('login succeeded');
    });
  });

  describe('trace truncation', () => {
    it('trace is truncated to first 3 lines', () => {
      const trace = 'line1\nline2\nline3\nline4\nline5';
      logger.error('error', trace);
      const callArg = (console.error as jest.Mock).mock.calls[0][0];
      const parsed = JSON.parse(callArg);
      expect(parsed.trace).toBe('line1 | line2 | line3');
    });

    it('trace with fewer than 3 lines is not truncated', () => {
      const trace = 'line1\nline2';
      logger.error('error', trace);
      const callArg = (console.error as jest.Mock).mock.calls[0][0];
      const parsed = JSON.parse(callArg);
      expect(parsed.trace).toBe('line1 | line2');
    });
  });
});
