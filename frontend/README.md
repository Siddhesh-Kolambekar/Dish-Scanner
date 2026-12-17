# Dish Scanner

## Introduction

Dish Scanner is a React-based application that allows users to scan QR and barcodes of food items to retrieve relevant information such as calorie count, nutritional facts, etc. It simplifies tracking food intake and helps users make healthier choices.

## Project Type

Fullstack

## Deployed App

Live link: https://dish-scanner-v1.pages.dev/
Data: MongoDB (users) and Firebase Realtime Database (dishes)

## Directory Structure

```
frontend/
├── index.html
├── eslint.config.js
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── .env.example
└── src/
    ├── main.jsx
    ├── index.css
    ├── app/          App shell: route table, route paths, providers, 404 page
    ├── components/   Shared UI (layout/Navbar, ui/*)
    ├── context/      FoodContext (scanned dish), NotificationContext (toasts)
    ├── lib/          api-client (axios + auth header), storage, config, error messages
    ├── features/     One folder per feature: pages, components, hooks, service
    │   ├── auth/
    │   ├── calorie/
    │   ├── dishes/
    │   ├── marketing/
    │   └── scanner/
    └── assets/       Images
```

Conventions: component files are `PascalCase.jsx`; every other file and folder is
`kebab-case`. Routes are lowercase and defined in `src/app/paths.js`; old
mixed-case URLs (e.g. `/Login`, `/KnowWhy`) redirect to the new ones.

## Video Walkthrough of the Project

https://drive.google.com/file/d/1B_J9I2YM9nENiuNhTaYHo_0wEusZ0EKu/view

## Features

- Scan QR to fetch food details
- Display nutritional information
- Store users in MongoDB and dishes in Firebase (private dishes are encrypted)
- User-friendly interface with smooth animations

## Design Decisions or Assumptions

- The app is optimized for mobile devices
- Users live in MongoDB; dishes live in Firebase Realtime Database
- Scanning functionality is implemented using a third-party library
- Minimalistic UI for better usability

## Installation & Getting Started

```bash
# Clone the repository
git clone https://github.com/Siddhesh-Kolambekar/Dish-Scanner.git
cd Dish-Scanner
git checkout v1.0

# Install and configure the frontend
cd frontend
npm install
cp .env.example .env      # set VITE_BACKEND_URL to your API

# Run the website
npm run dev

# Other scripts
npm run lint
npm run format:check
npm run build
```

## Usage

1. Open the application.
2. Click on the scan button.
3. Sign up and log in to start scanning.
4. Scan a food item QR code.
5. View the fetched details on the screen.

## APIs Used

- QR scanning library
- Restful API

## Technology Stack

- React.js
- MongoDB
- JavaScript (ES6+)
- HTML & CSS
- Third-party QR scanning library
