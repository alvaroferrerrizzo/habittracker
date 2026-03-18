# HabitFlow

A beautiful habit tracking app built with React and Capacitor for Android deployment. Data is stored locally on each device.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Android Studio (for Android builds)

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Opens the app in browser at `http://localhost:5173`

### Production Build
```bash
npm run build
```

## 📱 Android Deployment

### Build for Android
```bash
# Build web assets
npm run build

# Sync to Android project
npm run cap:sync

# Open in Android Studio
npm run cap:open
```

### Generate APK
1. Open Android Studio
2. Build > Build Bundle(s) / APK(s) > Build APK(s)
3. Find APK in `android/app/build/outputs/apk/debug/`

## 📁 Project Structure

```
habittracker/
├── src/
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # React entry point
│   └── index.css        # Tailwind CSS + animations
├── android/             # Native Android project
├── dist/                # Production build output
├── capacitor.config.ts  # Capacitor configuration
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind configuration
└── package.json
```

## ✨ Features

- 📅 Daily habit tracking with date navigation
- 🔥 Streak tracking and statistics
- 📊 11-day consistency heatmap
- 🏷️ Categories: Health, Work, Personal, Fitness, Finance
- 📱 Responsive design (mobile + desktop)
- 💾 **Local storage** - data stays on your device
- 📤 **Export to JSON** - backup your data anytime
- 🗑️ **Clear all data** - fresh start option

## 📝 License

MIT
