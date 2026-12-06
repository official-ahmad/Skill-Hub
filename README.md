# SkillHub

A student portal built for the **BSSE department at Air University Islamabad**. SkillHub gives students a single place to sign in, access learning resources, and stay organized, while administrators manage content through a dedicated admin portal.

🌐 **Live:** [auskillhub.tech](https://auskillhub.tech)

---

## Features

- **Google Sign-In** – quick, secure login with university accounts
- **Student Dashboard** – home page and navigation for browsing resources
- **Admin Portal** – separate admin login for managing portal content
- **Responsive UI** – works across desktop, tablet and mobile
- **Fast & lightweight** – built with Vite for instant dev server and optimized builds
- **Continuous deployment** – auto-deployed to production on Vercel

## Tech Stack

| Layer      | Technology     |
| ---------- | -------------- |
| Frontend   | React          |
| Styling    | Tailwind CSS   |
| Build tool | Vite           |
| Auth       | Google Sign-In |
| Linting    | ESLint         |
| Hosting    | Vercel         |

## Project Structure

```
Skill-Hub/
├── public/            # Static assets
├── src/               # Application source (components, pages, admin)
├── .env.example       # Example environment variables
├── eslint.config.js   # ESLint configuration
├── index.html         # App entry HTML
├── package.json       # Dependencies and scripts
├── vercel.json        # Vercel routing/deployment config
└── vite.config.js     # Vite configuration
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or newer
- npm (comes with Node.js)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/official-ahmad/Skill-Hub.git
cd Skill-Hub

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
```

Open `.env` and fill in your own values (for example, your Google OAuth client ID and any backend keys listed in `.env.example`).

### Run locally

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for production

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

## Environment Variables

All required variables are listed in [`.env.example`](.env.example). Never commit your real `.env` file – it is already covered by `.gitignore`.

## Deployment

The project is deployed on **Vercel**. Every push to `main` triggers a new production deployment. The `vercel.json` file handles SPA routing so that direct links to any page work correctly. A custom domain ([auskillhub.tech](https://auskillhub.tech)) is connected.

## Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

## Contributors

Thanks to everyone who has contributed to SkillHub:

- **Ahmad.(Author)** – [@official-ahmad](https://github.com/official-ahmad)
- **Muhammad Ahmad Ali** – [@beingahmadali](https://github.com/beingahmadali)
- **Huzaifa Sajjad** – [@HuzaifaSajjad588](https://github.com/HuzaifaSajjad588)

## Author

**Muhammad Ahmad Ali** – BSSE, Air University Islamabad
GitHub: [@official-ahmad](https://github.com/official-ahmad)
