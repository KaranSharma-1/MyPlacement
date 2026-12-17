// API integration tests: the real request() code runs, but fetch is replaced by a fake,
// so we can check exactly what is sent to the backend and how every reply is handled.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loginUser, registerUser, fetchJobs, createJob, setJobStatus, applyForJob } from './api';

// Builds a fake fetch response: { ok, status, json() }.
const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body
});

describe('api.js', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('login sends a POST with the email and password as JSON', async () => {
    fetch.mockResolvedValue(reply(200, { token: 't', user: { id: 1 } }));
    const data = await loginUser('a@b.com', 'secret1');

    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/\/auth\/login$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ email: 'a@b.com', password: 'secret1' });
    expect(data.token).toBe('t');
  });

  it('adds the saved token to the Authorization header', async () => {
    localStorage.setItem('token', 'my-token');
    fetch.mockResolvedValue(reply(200, []));
    await fetchJobs();
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer my-token');
  });

  it('sends no Authorization header when nobody is logged in', async () => {
    fetch.mockResolvedValue(reply(200, []));
    await fetchJobs();
    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('throws the server message (with the status code) when the reply is an error', async () => {
    fetch.mockResolvedValue(reply(401, { message: 'Invalid email or password' }));
    await expect(loginUser('a@b.com', 'wrong')).rejects.toMatchObject({
      message: 'Invalid email or password',
      status: 401
    });
  });

  it('gives a friendly message when the server cannot be reached', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(fetchJobs()).rejects.toThrow('Cannot reach the server');
  });

  it('refuses to call a localhost backend from a site running on the internet', async () => {
    vi.stubGlobal('location', { hostname: 'placify.vercel.app' });
    await expect(fetchJobs()).rejects.toThrow('built without the backend address');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('uses a default message when the error reply has no message', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      }
    });
    await expect(fetchJobs()).rejects.toThrow('Something went wrong');
  });

  it('CRUD calls use the right method and URL', async () => {
    fetch.mockResolvedValue(reply(200, {}));

    await createJob({ title: 'Dev' });
    await setJobStatus(7, 'Closed');
    await applyForJob(7);
    await registerUser({ name: 'A' });

    const calls = fetch.mock.calls.map(
      ([url, options]) => `${options.method} ${url.replace(/^.*\/api/, '')}`
    );
    expect(calls).toEqual([
      'POST /jobs',
      'PATCH /jobs/7/status',
      'POST /applications',
      'POST /auth/register'
    ]);
  });
});
