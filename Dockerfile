FROM node:20-slim

# Install system dependencies (ffmpeg and curl) required by frame extraction
RUN apt-get update && apt-get install -y ffmpeg curl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency definition files
COPY package*.json ./

# Install all dependencies including devDependencies (for TypeScript compiler)
RUN npm install

# Copy TypeScript configuration and source files
COPY tsconfig.json ./
COPY index.ts ./

# Build TypeScript code to JavaScript
RUN npm run build

# Clean up devDependencies to minimize image size
RUN npm prune --production

# Ensure required run directories exist
RUN mkdir -p /input /output

# Run the agent program by default
CMD ["npm", "start"]
