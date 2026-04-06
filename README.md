# FTO Approval System

**Commerce Business Unit · Workforce Management**

A Flexible Time Off (FTO) approval tool with separate Collaborator and Admin interfaces, built with React + Vite.

## Features

### Collaborator Interface
- Submit absence requests: FTO, Sick Leave, Medical, Bereavement, Jury Duty, Parental Leave
- FTO requires PM → WGM → Oracle Cloud approval flow
- All other absence types are auto-approved
- Track request status with visual step indicator

### Admin Interface (PM / WFM Lead / Delivery Head)
- **Weekly View**: Consumption by absence type per week (since March 2026)
- **Monthly View**: Aggregated monthly consumption with type breakdown
- **Requests**: Approve/deny FTO requests with AI recommendations
- **Settings**: Configure weekly hours cap (default: 1,200h)
- Color-coded stacked bars showing FTO, Sick, Medical, Bereavement, Jury, Parental

## Tech Stack

- React 18
- Vite 6
- localStorage for persistence
- Inline styles (Calibri font, Perficient brand green #004D3D)

---

## Local Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## Deploy to GitHub + Vercel

### Step 1: Push to GitHub

```bash
# Initialize git repo
git init
git add .
git commit -m "Initial commit: FTO Approval System"

# Create repo on GitHub (via github.com or CLI)
# Then push:
git remote add origin https://github.com/YOUR_USERNAME/fto-approval-system.git
git branch -M main
git push -u origin main
```

### Step 2: Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"**
3. Import your `fto-approval-system` repository
4. Vercel auto-detects Vite — no configuration needed
5. Click **"Deploy"**

Your app will be live at `https://fto-approval-system.vercel.app` (or your custom domain).

### Automatic Deploys

Every push to `main` will trigger a new deployment on Vercel automatically.

---

## Project Structure

```
fto-app/
├── index.html          # Entry HTML
├── package.json        # Dependencies & scripts
├── vite.config.js      # Vite configuration
├── .gitignore          # Git ignore rules
├── public/
│   └── favicon.svg     # Perficient "P" favicon
└── src/
    ├── main.jsx        # React entry point
    ├── index.css       # Global styles & reset
    └── App.jsx         # Full application (User + Admin)
```

## Brand

- Primary: `#004D3D` (Perficient Green)
- Accent: `#4CA97C`
- Font: Calibri
- Background: White
