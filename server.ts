import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const app = express();

// 1. Configure where to save temp files and how to name them
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const tempDir = path.join(__dirname, 'temp');
    // Ensure the temp folder exists
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    // Save with a unique timestamp to prevent overwriting files
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// 2. Define File Validation Rules (MIME Type & Max Size)
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // Limit: 50MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Validate that the uploaded file is actually a video
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'));
    }
  }
});

// 3. The Orchestration Endpoint
app.post('/api/upload-video', (req: Request, res: Response): void => {
  
  // Use the multer middleware to process the single file named "file"
  upload.single('file')(req, res, (err) => {
    // Error Handling for Validation Rules
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: "File too large. Maximum limit is 50MB." });
      }
      return res.status(400).json({ error: err.message });
    } else if (err) {
      if (err.message === 'INVALID_FILE_TYPE') {
        return res.status(400).json({ error: "Invalid file type. Please upload a valid video file." });
      }
      return res.status(500).json({ error: "An unexpected error occurred during upload." });
    }

    // Check if file actually exists in request
    if (!req.file) {
      return res.status(400).json({ error: "No video file provided." });
    }

    // Success! The file is verified and saved to temp folder
    const tempFilePath = req.file.path;
    
    // For now, return a placeholder until we build Steps 3-7 (Transcription & AI)
    return res.status(200).json({
      message: "Video uploaded and validated successfully!",
      tempPath: tempFilePath
    });
  });
});