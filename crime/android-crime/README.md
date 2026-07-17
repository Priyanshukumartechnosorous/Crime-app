# SafeMap AI — Android App

A React Native (Expo) Android companion app for the SafeMap AI platform.

## Features

| Feature | Details |
|---|---|
| **Heatmap Map** | Colored risk-zone circles matching the website (yellow/orange/red) |
| **Incidents Feed** | Real-time incident list pulled from the shared Neon PostgreSQL database |
| **Anonymous Reporting** | Submit reports without any personal data |
| **⚡ Geofence Alerts** | Push notification when you physically enter a high-risk (red) zone |

---

## Prerequisites

- Node.js ≥ 18
- [Expo CLI](https://docs.expo.dev/get-started/installation/): `npm install -g expo-cli`
- Android Studio + emulator **or** a physical Android device with **Expo Go** installed

---

## Setup

### 1. Install dependencies
```bash
cd android-crime
npm install
```

### 2. Set your API URL
Open `constants.ts` and update:
```ts
export const API_BASE_URL = 'https://your-deployed-app.vercel.app';
// For local: 'http://192.168.x.x:3000'  (your LAN IP, NOT localhost)
```

### 3. Run on Android
```bash
# With Expo Go (simplest — scan QR with your phone)
npx expo start

# Or on an emulator
npx expo start --android
```

---

## How Geofence Alerts Work

1. The app requests **foreground location** permission on first launch.
2. Every **15 seconds** it fetches your current coordinates.
3. It compares your position against all **high-risk zones** (score ≥ 65) using the Haversine formula.
4. If you are within **700 m** of a red zone, it fires an immediate local push notification:  
   `⚠️ You are entering: <Zone Name>. Stay alert.`
5. The alert won't fire again for the same zone until you leave (> 1 050 m away).

---

## Project Structure

```
android-crime/
├── App.tsx              # Root navigator
├── app.json             # Expo config
├── constants.ts         # API URL + geofence config
├── package.json
├── screens/
│   ├── MapScreen.tsx    # Heatmap + geofence
│   ├── IncidentsScreen  # Feed
│   └── ReportScreen.tsx # Anonymous report form
└── README.md
```

---

## Environment Notes

- All data is read from/written to the **same Neon PostgreSQL database** used by the web app via your Next.js API routes.
- No new backend is required.
- Location data is **never sent to the server** — geofencing is computed locally on the device.
