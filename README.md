# VoxVought

Multi-mode translator: Text, Image, Document & Video.

## Project Structure

```
VoxVought/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── main.js
│   ├── languages.js
│   ├── ui.js
│   ├── translator.js
│   ├── menu.js
│   ├── text-mode.js
│   ├── image-mode.js
│   ├── document-mode.js
│   └── video-mode.js
├── backend/
│   ├── server.py
│   └── requirements.txt
└── README.md
```

## Quick Start (Frontend)

```bash
cd VoxVought
python -m http.server 8080
```

Open http://localhost:8080

## Video Mode (Backend)

```bash
cd VoxVought/backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000
```

## Modes

| Mode     | File             | Description                         |
|----------|------------------|-------------------------------------|
| Text     | text-mode.js     | Type/paste → translate              |
| Image    | image-mode.js    | OCR → translate                     |
| Document | document-mode.js | PDF / DOCX / PPTX / TXT → translate |
| Video    | video-mode.js    | Whisper → translate                 |
