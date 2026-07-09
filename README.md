# 🔥 FireGuard AI

> **AI-Powered Fire & Smoke Detection System using Next.js, TypeScript, PostgreSQL, and Computer Vision**

FireGuard AI is a full-stack intelligent fire and smoke detection platform that leverages AI-based image analysis to detect fire and smoke from uploaded images and live camera feeds. The system provides real-time incident monitoring, alert management, and historical incident tracking through a modern web dashboard.

---

## 📖 Project Overview

Traditional fire detection systems rely on physical sensors, which may not always provide early warnings or visual confirmation. FireGuard AI addresses this limitation by using computer vision techniques to analyze images and video streams, enabling faster detection and centralized monitoring.

The application provides:

- 🔥 Fire Detection
- 🌫️ Smoke Detection
- 📷 Live Camera Monitoring
- 🖼️ Image Upload Analysis
- 🚨 Incident Alert Management
- 📊 Interactive Dashboard
- 🗄️ PostgreSQL Database Integration
- 📜 Incident History Logging

---

## ✨ Features

- 🔥 AI-powered Fire Detection
- 🌫️ AI-powered Smoke Detection
- 📹 Live Webcam Monitoring
- 📤 Image Upload Detection
- 📊 Dashboard with Detection Statistics
- 🚨 Incident Logging
- 📝 Alert History
- 🗂️ PostgreSQL Database
- ⚡ Fast Next.js Server
- 📱 Responsive UI

---

# 🛠️ Tech Stack

## Frontend

- Next.js 16
- React
- TypeScript
- Tailwind CSS
- shadcn/ui

## Backend

- Next.js API Routes
- Node.js

## Database

- PostgreSQL
- Drizzle ORM

## AI / Computer Vision

- AI-powered Image Analysis
- Live Camera Processing
- Image Upload Detection

## Development Tools

- VS Code
- Git
- GitHub
- npm

---

# 📂 Project Structure

```text
fireguard-ai/
│
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── db/
│   ├── lib/
│   ├── hooks/
│   └── styles/
│
├── drizzle.config.json
├── package.json
├── tsconfig.json
├── README.md
└── .gitignore
```

---

# ⚙️ Installation

## 1. Clone Repository

```bash
git clone https://github.com/DPrasanthReddy/fireguard-ai.git

cd fireguard-ai
```

---

## 2. Install Dependencies

```bash
npm install
```

---

## 3. Configure Environment Variables

Create a file named:

```text
.env.local
```

Example:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/app_db
```

---

## 4. Configure Database

Create a PostgreSQL database.

Example:

```text
Database Name: app_db
```

Push the schema:

```bash
npx drizzle-kit push
```

---

## 5. Run the Application

```bash
npm run dev
```

Open:

```
http://localhost:3000
```

---

# 📊 Modules

### 🏠 Dashboard

Displays:

- Total Incidents
- Active Alerts
- Recent Activity
- Detection Statistics

---

### 📷 Live Camera

- Real-time webcam feed
- Continuous AI detection
- Incident creation
- Alert generation

---

### 🖼️ Image Upload

Users can upload images for AI analysis.

The system:

- Processes image
- Detects fire/smoke
- Saves incident
- Displays result

---

### 📜 Incident History

Stores:

- Detection Type
- Confidence Score
- Detection Time
- Status

---

### 🚨 Alert System

Automatically generates alerts when:

- Fire is detected
- Smoke is detected

---

# 🗄️ Database

The project uses PostgreSQL with Drizzle ORM.

Main tables include:

### Incidents

- ID
- Label
- Confidence
- Image Path
- Detection Source
- Status
- Fire Ratio
- Smoke Ratio
- Core Ratio
- Created Time

### Alerts

- Alert ID
- Incident ID
- Alert Type
- Message
- Channel
- Created Time

---

# 🔄 System Workflow

```text
Image / Live Camera
          │
          ▼
 Image Processing
          │
          ▼
 AI Detection
          │
          ▼
 Fire / Smoke Prediction
          │
          ▼
 Incident Logging
          │
          ▼
 PostgreSQL Database
          │
          ▼
 Dashboard Update
          │
          ▼
 Alert Generation
```

---

# 📈 Future Enhancements

- ✅ Improve AI Model Accuracy
- ✅ Reduce False Positives
- ✅ Multi-Camera Monitoring
- ✅ Email Notifications
- ✅ SMS Alerts
- ✅ Push Notifications
- ✅ Fire Severity Estimation
- ✅ Smoke Density Analysis
- ✅ GPS-Based Incident Tracking
- ✅ Cloud Deployment
- ✅ Docker Support
- ✅ User Authentication
- ✅ Role-Based Access Control
- ✅ Analytics Dashboard
- ✅ Mobile Application

---

# 📸 Screenshots

> Add screenshots here after deployment.

Example:

```
Dashboard

Live Camera

Image Upload

Incident History

Alert Page
```

---

# 🚀 Deployment

The application can be deployed using:

- Vercel
- Docker
- Railway
- Render

---

# 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch

```bash
git checkout -b feature-name
```

3. Commit changes

```bash
git commit -m "Added new feature"
```

4. Push

```bash
git push origin feature-name
```

5. Open a Pull Request

---

# 📄 License

This project is developed for educational and research purposes.

---

# 👨‍💻 Author

**Dornadula Penchala Prasanth Reddy**

🎓 B.Tech – Computer Science & Engineering

💼 Aspiring Data Engineer

🔗 GitHub: https://github.com/DPrasanthReddy

---

## ⭐ Support

If you found this project useful, please consider giving it a ⭐ on GitHub!