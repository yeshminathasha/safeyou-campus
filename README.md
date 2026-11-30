# 🛡️ SafeYou Campus

**Student Safety & Smart Protection Platform**

SafeYou Campus is a cross-platform mobile app that helps female university students stay safe. It brings together one-tap SOS alerts, live location sharing, trusted contacts, safety timers, "Walk With Me" journey tracking, smart device offline detection, anonymous incident reporting and a campus risk heatmap.

> Higher National Diploma in Software Engineering 25.1F – Final Project (Group 18)
> School of Computing and Engineering, National Institute of Business Management (NIBM), Colombo 07
> Supervisor: Mr. Sampath Gamage

---

## 📖 Overview

University students often travel between campuses, hostels, libraries and public places, sometimes very early in the morning or late in the evening. Harassment, stalking, ragging and unsafe travel conditions are real concerns, and most existing safety apps only offer basic SOS alerts and location tracking.

**SafeYou Campus** goes further by providing a university-focused safety platform that combines emergency response, trusted contacts, journey monitoring, anonymous reporting and campus risk awareness, designed for Sri Lankan university students.

## 🔍 Research Gap

- Existing apps focus mainly on SOS alerts and location tracking
- Lack of university-focused safety systems, especially for Sri Lankan students
- Lack of anonymous incident reporting for harassment, ragging and similar issues
- Most apps are reactive and offer limited preventive features such as campus risk analysis and hotspot identification

## ✨ Key Features

| Feature | Description |
| --- | --- |
| 🚨 **Hold-for-SOS** | Press and hold to send an SOS with live location to selected trusted contacts, with an incident type (Harassment, Stalking, Unsafe Area, General, Other) |
| 🚓 **Extra Alert Targets** | Optionally alert Campus Police and Hospital along with trusted contacts |
| 👥 **Trusted Contacts** | Add up to 5 contacts with relationship, verification status, per-contact toggle and a primary contact |
| 📍 **Live Location Sharing** | Background location sharing with configurable modes (Always / Only during Walk With Me / Off) |
| 🚶‍♀️ **Walk With Me** | Share a live journey with a safety timer. Contacts are notified automatically if the timer runs out |
| 📴 **Smart Device Offline Detection** | Alerts trusted contacts if the user's device goes silent unexpectedly (60 s background heartbeat) |
| 🧍‍♀️ **Auto-SOS on Fall Detection** | Triggers an SOS automatically if a fall is detected |
| 🔕 **Silent Alert Mode** | Sends SOS without sound or visible screen alerts |
| 🕵️ **Anonymous Incident Reporting** | Report Harassment, Stalking, Ragging, Unsafe Area, Hazard or Other, with optional photo evidence |
| 📋 **My Reports** | Track the status of the incidents you have submitted |
| 🗺️ **Campus Risk Heatmap** | Map overlay showing low / moderate / high risk zones from reported incidents |
| 🔔 **Notification Settings** | Control SOS alerts, offline alerts, Walk With Me updates and incident report updates |
| 📊 **Admin Analytics Dashboard** | Admins monitor incident reports, SOS alerts and safety trends |

## 📱 App Screens

Registration · Sign-in · Dashboard · SOS Alert · Walk With Me · Report Incident · Campus Heatmap · Trusted Contacts · Settings · My Account · Notification Settings · Location Settings · Privacy & Security · My Reports

## 👤 User Roles

- **Student** – Registers, manages profile and trusted contacts, triggers SOS, shares live location, starts safety timers and journey tracking, submits incident reports.
- **Admin** – Manages users, views incident reports, monitors SOS alerts, and views the analytics dashboard.
- **Contact Person** – Receives emergency alerts and tracks the student's live location.

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript |
| Mobile Framework | React Native (Expo, SDK 54) |
| Navigation | React Navigation (bottom tabs + native stacks) |
| State Management | Zustand |
| Backend Platform | Supabase (Backend-as-a-Service) |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth (JWT-based) |
| File Storage | Supabase Storage |
| Real-time Sync | Supabase Realtime (WebSocket) |
| Serverless Logic | Supabase Edge Functions (Deno, TypeScript) |
| Maps | react-native-maps |
| SMS / Email Alerts | notify.lk, Resend, Textbelt |
| Native SMS Composer | expo-sms |
| Background Location | expo-location, expo-task-manager |
| Contacts Access | expo-contacts |
| File Export / Sharing | expo-file-system, expo-sharing |
| Push Notifications | Expo Notifications |
| Build & Distribution | EAS (Expo Application Services) |
| UI Design | Figma |
| Package Manager | npm |
| Version Control | Git & GitHub |

## 🗄️ Data Model

- **Users** – user ID, name, student ID, email, phone number
- **Trusted Contacts** – contact ID, user ID, name, relationship, contact number
- **SOS Alerts** – alert ID, user ID, latitude, longitude, date and time
- **Incident Reports** – report ID, user ID, incident type, description, location, date
- **Safety Timers** – timer ID, user ID, duration, status
- **Journey Tracking** – journey ID, user ID, start location, destination, journey status

### 🔒 Data Security

- Supabase Auth (JWT) for authentication
- Access control rules (Row Level Security) for data protection
- Encrypted communication over HTTPS
- Secure cloud storage for evidence files and images
- Anonymous reports do not attach the reporter's name

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS) and npm
- [Expo Go](https://expo.dev/go) on your phone, or an Android/iOS emulator
- A [Supabase](https://supabase.com/) project
- A Google Maps API key
- API keys for the SMS/email providers you plan to use (notify.lk, Resend, Textbelt)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Start the Expo development server
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS) to open the app.

### Environment Variables

Create a `.env` file in the project root (adjust the names to match your code):

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

Keys for notify.lk, Resend and Textbelt should be stored as **Supabase Edge Function secrets**, not in the app.

### Supabase Setup

1. Create a Supabase project and run your database schema / migrations.
2. Enable **Auth**, **Storage** (for incident evidence photos) and **Realtime**.
3. Deploy the Edge Functions that send SMS/email alerts:
   ```bash
   supabase functions deploy
   ```
4. Add your SMS/email provider keys as function secrets:
   ```bash
   supabase secrets set NOTIFY_LK_API_KEY=... RESEND_API_KEY=...
   ```

> ⚠️ Never commit `.env` files or API keys to a public repository.

### Build with EAS

```bash
npm install -g eas-cli
eas build --platform android
```

## 🧪 Testing

- **Unit Testing** – SOS alerts, location tracking, incident reporting modules
- **Integration Testing** – Communication between system modules
- **System Testing** – Full application against functional requirements
- **User Acceptance Testing (UAT)** – Feedback from university students

## 🛠️ Development Approach

The project follows the **Agile** software process model: Requirement Gathering → Analysis → Design → Development → Testing → Deployment → Maintenance.

| Phase | Duration | Activities |
| --- | --- | --- |
| Requirement Analysis | 1 week | Surveys, literature review |
| System Design | 3 weeks | Figma UI, UML diagrams |
| Development | 8 weeks | React Native components, Supabase integration |
| Testing | 3 weeks | Unit, integration, user acceptance tests |
| Deployment | 2 weeks | App release + admin dashboard |
| Evaluation | 2 weeks | Feedback collection, refinements |

## 🎯 Project Objectives

**Main Objective**
Develop a mobile-based student safety platform that enhances the personal security and well-being of female university students.

**Specific Objectives**
- Emergency SOS Alert System with real-time location sharing
- Trusted Contact Management System
- Live Location Sharing and Journey Tracking
- Safety Timer for automatic emergency escalation
- Anonymous Incident Reporting for campus-related safety issues
- Campus Risk Heatmap to identify unsafe locations
- Administrative Dashboard for safety monitoring and analytics

## 🎓 Target Market & Roadmap

**Primary users:** Female university students in Sri Lanka
**Secondary users:** University administrators, hostel wardens and guardians

**Roadmap**
1. Pilot deployment at NIBM
2. Feedback loop through in-app surveys and discussions
3. Partnerships with universities and the Sri Lanka Police
4. Scale across multiple campuses and integrate with national safety frameworks

## 💰 Cost of Development

No additional financial cost was incurred. The project was built using resources, software and facilities already available to the team (**Rs. 0.00**).

## 👩‍💻 Team – Group 18

| Name | Student ID |
| --- | --- |
| W.D.Y.N. Gunawardhana | COHNDSE251F-041 |
| S.D. Dewanarayana | COHNDSE25.1F-052 |
| T A S K P Thennakoon | COHNDSE251F-080 |
| R P Liyanapathirana | COHNDSE25.1F-081 |

## 📚 Keywords

`Student Safety` · `Campus Safety` · `SOS Alert` · `Real-time Location Sharing` · `GPS Tracking` · `Journey Tracking` · `Safety Timer` · `Trusted Contacts` · `Anonymous Reporting` · `Campus Risk Heatmap` · `Offline Detection` · `React Native` · `Expo` · `Supabase`

## 📄 License

This project was developed as an academic project at NIBM. Add a license here if you plan to open-source it (e.g. MIT).

---

<p align="center">Built to make campuses safer for students.</p>
