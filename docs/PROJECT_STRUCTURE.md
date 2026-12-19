# Proposed project structure

This is a planning structure, not a claim that these directories have already been implemented.

```text
NEXTGEN/
├── app/
│   ├── Models/
│   ├── Http/Controllers/
│   │   ├── AI/
│   │   ├── Tools/
│   │   ├── Business/
│   │   ├── Education/
│   │   ├── Design/
│   │   ├── Developer/
│   │   ├── Community/
│   │   └── Admin/
│   ├── Http/Middleware/
│   └── Services/
├── database/
│   ├── migrations/
│   └── seeders/
├── resources/
│   ├── views/
│   ├── css/
│   └── js/
├── routes/
├── storage/
├── tests/
├── public/
├── docs/
│   ├── ARCHITECTURE.md
│   └── PROJECT_STRUCTURE.md
└── README.md
```

Only the web server's public document root should expose the public directory. Keep .env and private storage outside public access.
