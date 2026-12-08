describe('email service', () => {
  const ORIGINAL_FETCH = global.fetch;

  const loadEmail = ({ config, nodemailer } = {}) => {
    jest.resetModules();
    jest.doMock('../src/config', () => config);
    jest.doMock('nodemailer', () =>
      nodemailer || { createTransport: jest.fn(() => ({ sendMail: jest.fn() })) }
    );
    return require('../src/utils/email');
  };

  const brevoConfig = (overrides = {}) => ({
    brevo: { apiKey: 'brevo-key', fromEmail: 'no-reply@example.com', fromName: 'EventSphere', ...overrides },
    smtp: {},
  });

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = ORIGINAL_FETCH;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('sends email via the Brevo HTTP API when BREVO_API_KEY is set', async () => {
    const sendMail = jest.fn();
    global.fetch.mockResolvedValue({ ok: true, status: 201, text: async () => '' });

    const sendEmail = loadEmail({
      config: {
        brevo: { apiKey: 'brevo-key-123', fromEmail: 'no-reply@example.com', fromName: 'EventSphere' },
        smtp: { host: 'smtp.example.com', port: 587, user: 'u', pass: 'p', from: 'EventSphere <no-reply@example.com>' },
      },
      nodemailer: { createTransport: jest.fn(() => ({ sendMail })) },
    });

    const result = await sendEmail({ to: 'user@example.com', subject: 'Reset', html: '<p>Hello</p>' });

    expect(result).toEqual({ delivered: true, via: 'brevo' });
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(options.method).toBe('POST');
    expect(options.headers['api-key']).toBe('brevo-key-123');
    expect(options.headers['Content-Type']).toBe('application/json');

    const body = JSON.parse(options.body);
    expect(body.sender).toEqual({ name: 'EventSphere', email: 'no-reply@example.com' });
    expect(body.to).toEqual([{ email: 'user@example.com' }]);
    expect(body.subject).toBe('Reset');
    expect(body.htmlContent).toBe('<p>Hello</p>');

    // Brevo takes priority over SMTP
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('does not throw when the Brevo API returns an error status', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 401, text: async () => '{"message":"unauthorized"}' });
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const sendEmail = loadEmail({ config: brevoConfig() });
    const result = await sendEmail({ to: 'user@example.com', subject: 'Hi', html: '<p>x</p>' });

    expect(result).toEqual({ delivered: false, error: true });
    expect(errorSpy).toHaveBeenCalledWith(
      '[MAIL:ERROR] Failed to send email to user@example.com:',
      expect.any(String)
    );
  });

  it('does not throw when the Brevo request fails at the network level', async () => {
    global.fetch.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.brevo.com'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const sendEmail = loadEmail({ config: brevoConfig() });
    const result = await sendEmail({ to: 'user@example.com', subject: 'Hi', html: '<p>x</p>' });

    expect(result).toEqual({ delivered: false, error: true });
  });

  it('aborts the Brevo request after the timeout', async () => {
    jest.useFakeTimers();
    global.fetch.mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () => reject(new Error('The operation was aborted')));
        })
    );
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const sendEmail = loadEmail({ config: brevoConfig() });
    const promise = sendEmail({ to: 'user@example.com', subject: 'Hi', html: '<p>x</p>' });

    jest.advanceTimersByTime(10000);
    const result = await promise;

    expect(result).toEqual({ delivered: false, error: true });
  });

  it('falls back to SMTP when Brevo is not configured', async () => {
    const sendMail = jest.fn().mockResolvedValue({ messageId: 'smtp-1' });
    const createTransport = jest.fn(() => ({ sendMail }));

    const sendEmail = loadEmail({
      config: {
        brevo: { apiKey: undefined, fromEmail: undefined, fromName: 'EventSphere' },
        smtp: { host: 'smtp.example.com', port: 587, user: 'u', pass: 'p', from: 'EventSphere <no-reply@example.com>' },
      },
      nodemailer: { createTransport },
    });

    const result = await sendEmail({ to: 'user@example.com', subject: 'Hi', html: '<p>x</p>' });

    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith({
      from: 'EventSphere <no-reply@example.com>',
      to: 'user@example.com',
      subject: 'Hi',
      html: '<p>x</p>',
    });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.messageId).toBe('smtp-1');
  });

  it('logs to the console when neither Brevo nor SMTP is configured', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const sendEmail = loadEmail({ config: { brevo: {}, smtp: {} } });
    const result = await sendEmail({ to: 'dev@example.com', subject: 'Hello', html: '<p>dev</p>' });

    expect(result).toEqual({ delivered: false, dev: true });
    expect(logSpy).toHaveBeenCalledWith('[MAIL:DEV] To: dev@example.com | Subject: Hello');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
