import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';

// 1. Setup Vitest Native Mocks
const mockTranscribe = vi.fn().mockResolvedValue('Mocked video transcript text');
vi.mock('./transcriptionService', () => ({
  transcribeVideo: (args: any) => mockTranscribe(args)
}));

vi.mock('./services/styleGeneration', () => ({
  generateStyledCaptions: vi.fn().mockResolvedValue({
    base_caption: 'Mock base',
    formal: 'Mock formal',
    sarcastic: 'Mock sarcastic',
    humorous_tech: 'Mock tech',
    humorous_non_tech: 'Mock non-tech'
  })
}));

// Import your exported app instance
import app from './server'; 

describe('🎬 POST /api/upload-video Endpoint Pipeline Tests', () => {
  const dummyFilePath = path.join(__dirname, 'test-dummy.mp4');

  beforeAll(() => {
    fs.writeFileSync(dummyFilePath, 'fake-video-stream-content');
  });

  afterAll(() => {
    if (fs.existsSync(dummyFilePath)) {
      fs.unlinkSync(dummyFilePath);
    }
  });

  // Test 1: Happy Path
  it('✅ 200: Should successfully upload, transcribe, generate styles, and clean up', async () => {
    const res = await request(app)
      .post('/api/upload-video')
      .attach('file', dummyFilePath);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'success');
    expect(res.body.captions).toHaveProperty('formal');
  });

  // Test 2: Missing File
  it('❌ 400: Should reject the request if no file payload is attached', async () => {
    const res = await request(app).post('/api/upload-video');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'No video file provided.');
  });

  // Test 3: Invalid MIME Type
  it('❌ 400: Should reject invalid file extensions', async () => {
    const textFilePath = path.join(__dirname, 'test-dummy.txt');
    fs.writeFileSync(textFilePath, 'plain text content');

    const res = await request(app)
      .post('/api/upload-video')
      .attach('file', textFilePath);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'Invalid file type. Please upload a valid video file.');

    fs.unlinkSync(textFilePath);
  });

  // Test 4: Pipeline Errors
  it('❌ 500: Should handle processing crashes gracefully', async () => {
    // Force the mock to reject for this specific run
    mockTranscribe.mockRejectedValueOnce(new Error('Whisper service offline'));

    const res = await request(app)
      .post('/api/upload-video')
      .attach('file', dummyFilePath);

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error');
  });
});