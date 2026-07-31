<div align="center">

# ✨ GestureSense AI

### Intelligent Human–Computer Interaction Using AI & Computer Vision

**Gesture Recognition • Emotion Detection • Sign Language Recognition • Virtual Mouse**

</div>

---

## 🌟 About the Project

**GestureSense AI** is an AI-powered human–computer interaction system designed to make computer interaction more **natural, intelligent, and touch-free**.

Using real-time computer vision, the system can understand **hand gestures, facial emotions, sign language, and hand movements** through a webcam.

The project combines multiple AI-based interaction methods into one unified application.

---

## 🚀 Key Features

### 🖐️ Hand Gesture Recognition
Detects hand landmarks and recognizes different hand gestures in real time using computer vision.

### 😊 Emotion Detection
Analyzes facial expressions through the webcam and identifies emotions such as:

**Happy • Sad • Angry • Neutral**

### 🤟 Sign Language Recognition
Recognizes hand signs and converts detected signs into readable text.

### 🖱️ Virtual Mouse
Allows users to control the computer cursor using hand movements and gestures for touch-free interaction.

### 📊 Interactive Dashboard
Provides a modern interface to access and manage all AI modules from one place.

---

## 🧠 Core Modules

| Module | Description |
|---|---|
| 🖐️ **Gesture Recognition** | Detects and classifies hand gestures |
| 😊 **Emotion Detection** | Recognizes facial emotions |
| 🤟 **Sign Language** | Converts hand signs into text |
| 🖱️ **Virtual Mouse** | Controls cursor using hand movements |
| 📊 **Dashboard** | Provides access to all modules |

---

## 🛠️ Technology Stack

### 🎨 Frontend

`React` • `TypeScript` • `TanStack Start` • `Vite` • `Tailwind CSS`

### 🧠 Computer Vision

`MediaPipe` • `OpenCV`

### ⚙️ Backend

`Python` • `FastAPI` • `Uvicorn`

### 🔧 Development Tools

`Visual Studio Code` • `Git` • `GitHub` • `npm`

---

## 🏗️ System Architecture

```text
                    ┌───────────────────┐
                    │   Webcam Input    │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Image Processing  │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌──────────────────────────────┐
              │ AI / Computer Vision Engine  │
              └──────────────┬───────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
          ▼                  ▼                  ▼
     Hand Gesture       Face Emotion       Sign Language
      Detection          Detection          Recognition
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                             ▼
                   ┌────────────────────┐
                   │ GestureSense AI UI │
                   └─────────┬──────────┘
                             │
                             ▼
                   Real-Time Interaction
```

---

## 📁 Project Structure

```text
hand-heart-sync/
│
├── backend/
│   ├── app.py
│   ├── emotion.py
│   ├── gesture.py
│   ├── sign_language.py
│   ├── virtual_mouse.py
│   └── requirements.txt
│
├── public/
│   └── logo.png
│
├── src/
│   ├── components/
│   ├── lib/
│   ├── routes/
│   └── styles.css
│
├── package.json
├── package-lock.json
├── vite.config.ts
└── README.md
```

---

# 💻 Getting Started

## 1️⃣ Clone the Repository

```bash
git clone <your-repository-url>
cd hand-heart-sync
```

## 2️⃣ Install Frontend Dependencies

```bash
npm install
```

## 3️⃣ Start the Frontend

```bash
npm run dev
```

Vite will display a local development URL such as:

```text
http://localhost:8080
```

Open that URL in your browser.

---

# 🐍 Backend Setup

Open a **second terminal**.

```bash
cd backend
```

Install the Python dependencies:

```bash
pip install -r requirements.txt
```

Start the backend server:

```bash
python app.py
```

The backend normally runs at:

```text
http://127.0.0.1:8000
```

---

## ▶️ Running the Complete Application

You need **two terminals**.

### Terminal 1 — Frontend

```bash
npm run dev
```

### Terminal 2 — Backend

```bash
cd backend
python app.py
```

Then open the frontend URL displayed by Vite.

---

## 🎯 Project Objective

The primary objective of **GestureSense AI** is to develop an intelligent and touch-free human–computer interaction system by integrating:

> 🖐️ Gesture Recognition  
> 😊 Emotion Detection  
> 🤟 Sign Language Recognition  
> 🖱️ Virtual Mouse Control

into a single real-time application.

---

## 🔮 Future Enhancements

- 🚀 Improve gesture recognition accuracy
- 🤟 Support a larger sign-language vocabulary
- 🔊 Convert recognized signs into speech
- 😊 Improve facial emotion classification
- 🖐️ Add customizable gestures
- 📱 Improve mobile-device support
- ⚡ Optimize real-time processing performance

---

## ✅ Project Status

| Component | Status |
|---|---|
| 🖐️ Gesture Recognition | ✅ Working |
| 😊 Emotion Detection | ✅ Working |
| 🤟 Sign Language Recognition | ✅ Working |
| 🖱️ Virtual Mouse | ✅ Working |
| 📊 Frontend Dashboard | ✅ Working |
| ⚙️ Python Backend | ✅ Working |

---

<div align="center">

### ✨ GestureSense AI

**Making Human–Computer Interaction More Natural Through AI**

</div>