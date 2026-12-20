# SI-Asisten-AI

**Your AI Workspace for Academic and Project Productivity.**

SI-Asisten-AI is an AI-powered academic productivity platform designed to help university students manage academic projects, organize knowledge, and accomplish complex tasks through intelligent AI assistance.

Rather than functioning as a conventional AI chatbot, SI-Asisten-AI introduces a project-centered workspace where users can organize their work, provide relevant context, interact with AI, and generate reusable outputs.

---

## Overview

Academic activities often involve multiple projects, documents, research materials, and complex assignments. Students frequently need to switch between different tools to manage these activities, resulting in fragmented information and repetitive workflows.

SI-Asisten-AI aims to address this problem by bringing project management, contextual AI assistance, and academic productivity tools into one integrated platform.

Each project acts as a central workspace where users can organize files, maintain context, interact with AI, and generate outputs relevant to their work.

## Project Objectives

The main objectives of SI-Asisten-AI are:

- Provide a centralized workspace for managing academic projects.
- Integrate AI assistance into academic and project workflows.
- Enable context-aware AI interactions using relevant project information.
- Reduce repetitive tasks through intelligent AI-powered tools.
- Generate structured and reusable academic deliverables.
- Support a flexible architecture that can integrate multiple AI providers and models.

## Core Concepts

### 1. Project-Centered Workspace

Projects are the foundation of the platform.

Each project provides an independent workspace where users can organize relevant information, manage documents, and perform AI-assisted activities.

### 2. Context-Aware AI

AI tools can utilize relevant project context, including user-selected files and information.

Users remain in control of the information provided to AI.

### 3. Reusable Artifacts

AI-generated outputs are designed to become reusable deliverables rather than temporary chatbot responses.

Artifacts may include documents, reports, diagrams, research outputs, and other academic materials.

### 4. Multi-Provider AI Architecture

The system is designed around a unified AI provider abstraction.

This approach allows the platform to integrate different AI providers and models without tightly coupling the application to a single provider.

---

## Key Features

### Project Management
- Create and manage academic projects.
- Organize project information in dedicated workspaces.
- Maintain project ownership and data isolation.

### Project File Management
- Upload and manage project documents.
- Store files using private storage.
- Validate file types and file sizes.
- Access project files through ownership-validated operations.

### AI Chat Assistant *(Planned)*
- Context-aware conversations.
- Project-based AI assistance.
- AI interactions using relevant project files.
- Support for multiple AI providers and models.

### AI-Powered Academic Tools *(Planned)*

The platform is designed to progressively introduce specialized AI tools:

- Interview Analyzer
- Diagram Generator
- PRD Generator
- Research Assistant
- Report Generator
- AI Coding Assistant

---

## System Architecture

SI-Asisten-AI follows a **Modular Monolith Architecture**.

The application is organized into separate frontend and backend components while maintaining a unified application repository.

```mermaid
flowchart TB
    U[User]

    subgraph FE[Frontend Layer]
        UI[React Application]
        API[API Integration]
    end

    subgraph BE[Backend Layer]
        AUTH[Authentication Module]
        PM[Project Management]
        FM[File Management]
        AI[AI Integration Layer]
    end

    DB[(MySQL Database)]
    FS[(Private File Storage)]
    PROVIDER[External AI Providers]

    U --> UI
    UI --> API
    API --> AUTH
    API --> PM
    API --> FM
    API --> AI

    AUTH --> DB
    PM --> DB
    FM --> DB
    FM --> FS
    AI --> PROVIDER
```

*Note: The AI integration layer and external AI provider connections represent the planned architecture.*

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Backend | Laravel |
| Backend API | REST API |
| Authentication | Laravel Sanctum |
| Database | MySQL |
| AI Integration | OpenAI API (planned) |
| Architecture | Modular Monolith |
| Repository | Monorepo |

## Project Structure

```text
SI-ASSISTANT-AI/
│
├── frontendFolder/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── BackendFolder/
│   ├── app/
│   ├── routes/
│   ├── database/
│   ├── storage/
│   ├── config/
│   ├── composer.json
│   └── ...
│
└── README.md
```

## Development Status

The project is currently under active development.

| Feature | Status |
|---|---|
| Application foundation | Implemented |
| User authentication | Implemented |
| Project management | Implemented |
| Project file management | Implemented |
| Private file storage | Implemented |
| AI provider abstraction | Planned |
| AI Chat Assistant | Planned |
| Interview Analyzer | Planned |
| Diagram Generator | Planned |
| PRD Generator | Planned |
| Research Assistant | Planned |
| Report Generator | Planned |
| AI Coding Assistant | Planned |

## Development Roadmap

The development process follows a gradual implementation approach.

1. **Foundation & Workspace**
   - Application setup
   - Authentication
   - Project management
   - Project file management

2. **AI Integration**
   - AI provider abstraction
   - AI Chat Assistant
   - Project-aware context integration

3. **Specialized AI Tools**
   - Interview Analyzer
   - Diagram Generator
   - PRD Generator

4. **Academic Productivity Tools**
   - Research Assistant
   - Report Generator
   - AI Coding Assistant

5. **Platform Enhancement**
   - Multi-provider AI support
   - Artifact management
   - Performance and security improvements

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- PHP
- Composer
- Node.js and npm
- MySQL
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd SI-ASSISTANT-AI
```

### 2. Backend Setup

```bash
cd BackendFolder

composer install

cp .env.example .env

php artisan key:generate
```

Configure your database credentials in the `.env` file.

Run database migrations:

```bash
php artisan migrate
```

Start the Laravel development server:

```bash
php artisan serve
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontendFolder

npm install

npm run dev
```

### 4. Access the Application

Open the local development URL provided by Vite in your browser.

---

## Project Vision

SI-Asisten-AI aims to become more than an AI chatbot.

It is envisioned as an integrated academic productivity environment where projects, knowledge, AI assistance, and deliverables work together within a single ecosystem.

By combining project-centered context with intelligent AI capabilities, SI-Asisten-AI seeks to make academic and project workflows more organized, efficient, and productive.

---

## License

License information will be added as the project moves toward its public release.

---

**SI-Asisten-AI — Building a smarter workspace for academic productivity.**
