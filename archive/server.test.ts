import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app, { startServer } from './server/index';

describe('POST /api/upload-video', () => {
  beforeAll(async () => {
    await startServer({ enableVite: false, listen: false });
  });

  it('rejects requests without an uploaded file', async () => {
    const response = await request(app).post('/api/upload-video');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No video file provided.' });
  });

  it('rejects a file whose declared MIME type is not video', async () => {
    const response = await request(app)
      .post('/api/upload-video')
      .attach('file', Buffer.from('not a video'), {
        filename: 'payload.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid file type. Please upload a valid video file.' });
  });
});
