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
│   ├── document-mode.js
└── README.md
```

## Quick Start (Frontend)

```bash
cd VoxVought
python -m http.server 8080
```

Open http://localhost:8080

```

## Modes

| Mode     | File             | Description                         |
|----------|------------------|-------------------------------------|
| Text     | text-mode.js     | Type/paste → translate              | 
| Document | document-mode.js | PDF / DOCX / PPTX / TXT → translate |

