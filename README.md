🛡️ SafeYou Campus

Women Safety & Smart Protection Platform

A mobile-based safety platform designed for female university students. SafeHer Campus combines emergency alerts, live location sharing, journey monitoring and campus risk awareness in a single app.

Higher National Diploma in Software Engineering 25.1F – Final Project (Group 18) School of Computing and Engineering, National Institute of Business Management (NIBM), Colombo 07

📖 Overview

University students often travel between campuses, hostels, libraries and public places, sometimes very early in the morning or late in the evening. Harassment, stalking, ragging and unsafe travel conditions are real concerns, and most existing safety apps only offer basic SOS alerts and location tracking.

SafeHer Campus goes further by providing a university-focused, proactive safety platform that includes trusted contact management, anonymous incident reporting, journey tracking, and campus risk visualization, built with Sri Lankan university students in mind.

✨ Key Features
Feature	Description
🚨 Emergency SOS Alert	One-tap alert that sends the user's real-time location to trusted contacts
👥 Trusted Contact Management	Add and manage guardians / trusted people who get notified in emergencies
📍 Live Location Sharing	Share live location with trusted contacts
⏱️ Safety Timer	Automatic emergency escalation if the user doesn't check in on time
🚶‍♀️ Walk With Me (Journey Tracking)	Track a journey from start to destination with status updates
📴 Smart Device Offline Detection	Detects when the user's device goes offline during a safety session
🕵️ Anonymous Incident Reporting	Report harassment, ragging and other campus issues anonymously
🗺️ Campus Risk Heatmap	Visualize unsafe locations on campus to help avoid risky areas
📊 Admin Dashboard	Lets administrators monitor incidents, SOS alerts and safety analytics
👤 User Roles
Student – Registers, manages profile and trusted contacts, activates SOS, starts safety timers and journey tracking, submits incident reports.
Admin – Manages users, views incident reports, monitors SOS alerts, and analyzes safety trends via the dashboard.
Contact Person – Receives alerts and live location from the student.
🧰 Tech Stack
Component	Technology
Frontend	Flutter
Language	Dart
Backend Services	Firebase
Database	Cloud Firestore
Authentication	Firebase Authentication
File Storage	Firebase Storage
Push Notifications	Firebase Cloud Messaging (FCM)
Maps	Google Maps API
UI Design	Figma
Version Control	Git & GitHub
🗄️ Data Model (Cloud Firestore)
Users – userId, name, studentId, email, phoneNumber
Trusted Contacts – contactId, userId, name, relationship, contactNumber
SOS Alerts – alertId, userId, latitude, longitude, dateTime
Incident Reports – reportId, userId, incidentType, description, location, date
Safety Timers – timerId, userId, duration, status
Journey Tracking – journeyId, userId, startLocation, destination, journeyStatus
🔒 Data Security
Firebase Authentication for user authentication
Firestore Security Rules for access control
Encrypted communication over HTTPS
Secure cloud storage for evidence files and images
🚀 Getting Started
Prerequisites
Flutter SDK
Android Studio or VS Code with the Flutter extension
A Firebase project
A Google Maps API key
Installation
bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
flutter pub get

# 3. Run the app
flutter run
Firebase & Maps Setup
Create a Firebase project and add your Android (and iOS) app.
Download google-services.json and place it in android/app/ (and GoogleService-Info.plist in ios/Runner/ for iOS).
Enable Authentication, Cloud Firestore, Storage and Cloud Messaging in the Firebase console.
Add your Google Maps API key to the Android/iOS configuration.

⚠️ Never commit API keys or Firebase config files with secrets to a public repository.

🧪 Testing
Unit Testing – SOS alerts, location tracking, incident reporting modules
Integration Testing – Communication between system modules
System Testing – Full application against functional requirements
User Acceptance Testing (UAT) – Feedback from university students
bash
flutter test
🛠️ Development Approach

The project follows the Agile software process model: Requirement Gathering → Analysis → Design → Development → Testing → Deployment → Maintenance.

Implementation Phases
Requirement Analysis – gather requirements, analyze existing systems, identify research gaps
System Design – architecture, UML diagrams, database design, UI mockups
Development – authentication, SOS, trusted contacts, safety timer, journey tracking, anonymous reporting, risk heatmap
Testing – unit, integration and user acceptance testing
Deployment & Evaluation – deploy, evaluate performance, collect feedback
🎯 Project Objectives
Build an Emergency SOS system with real-time location sharing
Develop a Trusted Contact Management System
Provide Live Location Sharing and Journey Tracking
Implement a Safety Timer with automatic escalation
Enable Anonymous Incident Reporting for campus issues
Create a Campus Risk Heatmap to identify unsafe locations
Provide an Administrative Dashboard for monitoring and analytics
👩‍💻 Team – Group 18
Name	Student ID
W.D.Y.N. Gunawardhana	COHNDSE251F-041
S.D. Dewanarayana	COHNDSE25.1F-052
T A S K P Thennakoon	COHNDSE251F-080
R P Liyanapathirana	COHNDSE25.1F-081
📚 Keywords

Women Safety · Campus Safety · SOS Alert · Real-time Location Sharing · GPS Tracking · Journey Tracking · Safety Timer · Trusted Contacts · Anonymous Reporting · Campus Risk Analysis · Flutter · Firebase

📄 License

This project was developed as an academic project at NIBM. Add a license here if you plan to open-source it (e.g. MIT).

<p align="center">Made with ❤️ to build a safer campus for women.</p>
