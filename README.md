# LocalMind

### Your AI. Your Machine. Your Space.

<p align="center">
  <a href="https://github.com/lakshyadeep-glitch/Local-Mind/releases/latest">
    <img src="https://img.shields.io/badge/DOWNLOAD-LOCALMIND_v0.1.0-success?style=for-the-badge&logo=windows" alt="Download LocalMind">
  </a>
</p>

<p align="center">
  <img src="src-tauri/icons/localmind-logo.svg" width="110" alt="LocalMind logo">
</p>

<p align="center">
  <strong>A personal AI workspace designed to run locally on your computer.</strong>
</p>

A locally running AI desktop assistant powered by **Ollama and Qwen3**, built with React, Tauri and SQLite.

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)
![AI](https://img.shields.io/badge/AI-Qwen3-orange)
![Runtime](https://img.shields.io/badge/runtime-Ollama-black)

---

## Overview

LocalMind is an experimental desktop AI assistant that brings locally running language models into a simple desktop interface.

Instead of relying on a hosted AI API for responses, LocalMind communicates with a language model running on your own machine through Ollama.

Conversations are stored locally using SQLite.

The goal is simple: create a lightweight, accessible and customizable AI workspace.

## Screenshots

### Dark Mode — Main Interface

![LocalMind Main Interface](docs/screenshots/main-chat.png)

### Settings

![LocalMind Settings](docs/screenshots/settings.png)

### Light Mode

![LocalMind Light Theme](docs/screenshots/light-theme.png)

## Features

- **Local AI:** Communicates with locally running Qwen3 through Ollama.
- **Desktop Application:** Built using Tauri 2 and React.
- **Persistent Conversations:** Stores chat history using SQLite.
- **Chat Management:** Create, open and delete conversations.
- **Custom AI Identity:** Uses a system prompt to establish LocalMind's identity.
- **Theme Support:** Dark and light modes.
- **Minimal Interface:** Clean desktop-focused design.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| JavaScript | Application logic |
| Tauri 2 | Desktop framework |
| Rust | Native application backend |
| SQLite | Local conversation storage |
| Ollama | Local AI runtime |
| Qwen3 1.7B | Language model |
| Vite | Development and build tooling |

---

## Download

### Windows

**Latest Release: [LocalMind v0.1.0](https://github.com/lakshyadeep-glitch/Local-Mind/releases/latest)**

Choose your preferred installer:

- **[Download EXE Installer](https://github.com/lakshyadeep-glitch/Local-Mind/releases/latest/download/LocalMind_0.1.0_x64-setup.exe)** — Recommended
- **[Download MSI Installer](https://github.com/lakshyadeep-glitch/Local-Mind/releases/latest/download/LocalMind_0.1.0_x64_en-US.msi)**

### Requirements

- Windows 10 or Windows 11 (64-bit).
- Ollama installed and running.
- Qwen3 1.7B model downloaded.

**Important:** Ollama and the AI model are not included in the installers. Install Ollama separately and download the model using:

```bash
ollama pull qwen3:1.7b
```

Start Ollama before opening LocalMind.

---

## Run from Source

### 1. Clone the repository

```bash
git clone https://github.com/lakshyadeep-glitch/Local-Mind.git
```

### 2. Enter the project directory

```bash
cd Local-Mind
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development application

```bash
npx tauri dev
```

### 5. Build the desktop application

```bash
npx tauri build
```

The generated Windows installers can be found under:

```text
src-tauri/target/release/bundle/
```

## Project Structure

```text
Local-Mind/
├── docs/
│   └── screenshots/
│       ├── main-chat.png
│       ├── settings.png
│       └── light-theme.png
├── public/
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── database.js
│   └── main.jsx
├── src-tauri/
│   ├── capabilities/
│   ├── src/
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── package-lock.json
└── README.md
```

## Roadmap

- [x] Initial desktop application
- [x] Ollama integration
- [x] Qwen3 1.7B integration
- [x] SQLite conversation storage
- [x] Basic chat management
- [x] Custom system identity
- [ ] Streaming AI responses
- [ ] Markdown and code syntax highlighting
- [ ] Persistent user memory
- [ ] Chat search and export
- [ ] Multiple model selection
- [ ] Improved settings and customization

## Privacy

LocalMind is designed around local AI inference.

- AI responses are generated through a local Ollama instance.
- Conversations are stored in a local SQLite database.
- No hosted AI API is required for the current chat workflow.

Your computer runs the model and stores the conversation data.

## Contributing

LocalMind is an ongoing personal project. Suggestions, bug reports and contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Submit a pull request.

## Developer

**Lakshya Deep Ningwal**

Computer Science and Engineering student interested in software development, AI and open-source technology.

GitHub: [@lakshyadeep-glitch](https://github.com/lakshyadeep-glitch)

---

<p align="center">
  <strong>LocalMind — Your AI. Your Machine. Your Space.</strong>
</p>
