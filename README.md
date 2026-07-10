# Caption Studio

Caption Studio is a modern, full-stack React web application designed to automatically generate high-quality video captions in multiple styles using advanced AI. The application provides a streamlined workspace for creators to upload video summaries, process them, and receive distinct caption variations suitable for different audiences and platforms.

## Core Features

- **Automated Caption Generation**: Process video inputs or summaries to generate four distinct caption styles (e.g., Professional, Engaging, Humorous, Concise).
- **Project Library**: Automatically save and manage past generated captions and exported files within your personal library.
- **Account Management**: Comprehensive user authentication using Firebase, with support for usage metrics, real-time credit tracking, and detailed activity logs.
- **Data Export**: Export generated captions in structured formats like JSON for easy integration with video editing workflows.
- **Internationalization**: Fully localized interface supporting multiple languages.
- **Theme Support**: Seamless light and dark mode integration.
- **Customizable Settings**: Adjust AI model preferences, default file output formats, and audio-to-text processing priorities.

## Application Structure

The interface is divided into several main views, accessible via the persistent sidebar navigation:
- **Dashboard**: The primary workspace for uploading new videos and reviewing generated captions.
- **Library**: An organized view of past exports and projects.
- **Settings**: Configuration options for the AI pipeline and application behavior.
- **API Keys**: Secure management of third-party integration credentials.
- **Profile**: Account management, security settings (password, 2FA), and detailed usage metrics history.

## How to Use

### 1. Getting Started
To begin using Caption Studio, launch the application and create an account or sign in. If you are exploring the app as a guest, some features such as saving to the library and exporting may require authentication.

### 2. Creating a New Project
- Navigate to the **Dashboard** via the sidebar.
- Click the "New Project" button to reset the workspace.
- Upload a video file or provide the required media input in the upload zone.
- Click "Generate Captions" to initiate the AI processing pipeline.

### 3. Reviewing and Editing Captions
- Once the pipeline completes, the application will display four distinct stylistic variations of captions.
- You can regenerate the captions if you require different variations.
- Select the preferred style and use the provided tools to make manual edits if necessary.

### 4. Exporting Data
- Scroll to the bottom of the completed project workspace to find the export options.
- Click "Export JSON" to download the finalized captions to your local device.
- All exported files will be securely logged in your account history and accessible via the **Library** tab.

### 5. Managing Your Account
- Access the **Profile** view to monitor your daily AI credit usage limits.
- Navigate to the **History** tab within your profile to view a comprehensive timeline of your generations, uploads, and exports.
- Use the **Settings** menu to adjust your preferred default output formats and localization preferences.

## Technical Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Vite
- **Backend & Database**: Express, Firebase (Authentication, Firestore)
- **AI Processing**: Google Gemini API integration for natural language generation

## Collaborative Development

If you are working on a collaborative GitHub repository owned by another user:
1. Ensure the repository owner has granted you "Write" or "Maintain" access to the repository.
2. Clone the repository to your local machine using standard Git commands.
3. Create a feature branch for your changes.
4. Commit your changes locally.
5. Push your feature branch to the remote repository.
6. Open a Pull Request (PR) for the repository owner to review and merge your contributions.
