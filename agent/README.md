# Video Captioning Agent (Track 2)

This directory contains a complete, Dockerized agent that fulfills the requirements for **Track 2: Video Captioning Agent** of the AMD Developer Hackathon.

## Architecture

1. The agent is a Node.js script written in TypeScript.
2. It uses `@google/genai` to upload the video files to Gemini, processes the captions using `gemini-3.5-flash`, and writes the results out to the required format.
3. It handles the input from `/input/tasks.json` and outputs to `/output/results.json` as requested.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed locally.
- A Gemini API key (you must inject this into the container at runtime).

## Local Testing

You can build and test the container locally using the provided `tasks.json` example.

1. **Build the image (must be linux/amd64 as per requirements):**
   ```bash
   docker buildx build --platform linux/amd64 -t video-agent:latest .
   ```

2. **Run the container locally:**
   ```bash
   docker run --platform linux/amd64 --rm \
     -v $(pwd)/tasks.json:/input/tasks.json \
     -v $(pwd):/output \
     -e GEMINI_API_KEY="your_api_key_here" \
     video-agent:latest
   ```

3. **Check the output:**
   After the container exits, you should see a `results.json` generated in this folder.

## Submitting

To submit your agent, push the built image to a public registry (e.g., Docker Hub or GitHub Container Registry):

```bash
docker tag video-agent:latest your-dockerhub-username/video-agent:latest
docker push your-dockerhub-username/video-agent:latest
```

Then provide your image URL (e.g., `your-dockerhub-username/video-agent:latest`) in the hackathon submission portal. **Ensure you configure your GEMINI_API_KEY environment variable in the submission settings as required!**
