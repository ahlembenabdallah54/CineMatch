# 🎬 CineMatch

<div align="center">

**Discover movies. Connect through cinema.**

Find people who share your passion for movies.

<img src="https://img.shields.io/badge/Angular-Frontend-DD0031?logo=angular&logoColor=white" alt="Angular" />
<img src="https://img.shields.io/badge/Ionic-Framework-3880FF?logo=ionic&logoColor=white" alt="Ionic" />
<img src="https://img.shields.io/badge/Firebase-Backend-FFCA28?logo=firebase&logoColor=black" alt="Firebase" />
<img src="https://img.shields.io/badge/TMDB-Movie%20API-01B4E4?logo=themoviedatabase&logoColor=white" alt="TMDB" />

</div>

## 🍿 About CineMatch

**CineMatch** is a movie-based social application that brings cinema lovers together.

Users can discover movies, create their own favorite movie collections, manage their profiles, and find other users who share similar cinematic interests.

The application uses a compatibility algorithm to calculate how closely two users' movie preferences match.

## ✨ Key Features

| Feature | Description |
|---|---|
| 🔐 Authentication | Secure registration and login |
| 🎥 Movie Discovery | Explore movies and view movie details |
| ❤️ Favorites | Create and manage a personal movie collection |
| 👤 User Profiles | Manage personal information and profile photos |
| 💜 Smart Matching | Discover users with similar movie preferences |
| 📊 Compatibility Score | Calculate similarity based on multiple movie-related criteria |
| 🛡️ Admin Management | Manage users and deactivate accounts |
| 🎬 Landing Page | Cinematic introduction to the application |

## 📸 Application Preview

### Landing Page

<div align="center">
  <img src="src/screenshots/landing-page.png" alt="CineMatch Landing Page" width="85%" />
</div>

### Home Page

<div align="center">
  <img src="src/screenshots/home.png" alt="CineMatch Home Page" width="85%" />
</div>

### Login Page

<div align="center">
  <img src="src/screenshots/loginpage.png" alt="CineMatch Login Page" width="85%" />
</div>

### User Profile

<div align="center">
  <img src="src/screenshots/profile.png" alt="CineMatch User Profile" width="85%" />
</div>

### Matching Page

<div align="center">
  <img src="src/screenshots/match.png" alt="CineMatch Matching Page" width="85%" />
</div>

## 🧠 Matching Algorithm

CineMatch evaluates compatibility between users using four criteria:

| Criterion | Weight |
|---|---:|
| Favorite Movies | 40% |
| Movie Genres | 25% |
| Actors | 20% |
| Release Years | 15% |
| **Total** | **100%** |

A user is displayed as a potential match when the compatibility score is **greater than 75%**.

This multidimensional approach goes beyond matching users based only on their favorite movies.

## 🛠️ Tech Stack

- **Angular** – Frontend application framework
- **Ionic** – Cross-platform UI framework
- **TypeScript** – Application programming language
- **SCSS** – Styling
- **Firebase Authentication** – User authentication
- **Cloud Firestore** – Database
- **TMDB API** – Movie information, genres, and cast data

## 🚀 Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- [Angular CLI](https://angular.dev/tools/cli)
- [Ionic CLI](https://ionicframework.com/docs/cli)

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
```

### 2. Navigate to the project

```bash
cd CineMatch
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Firebase and TMDB

Configure your Firebase project and TMDB API credentials in the environment files used by the application (`src/environments/`).

> **Important:** Never commit private API keys, passwords, or Firebase service-account credentials to a public repository.

### 5. Run the application

```bash
ionic serve
```

The application will be available at the local development address displayed in your terminal.

## 📁 Project Structure

```text
CineMatch/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── home/
│   │   ├── landing/
│   │   ├── login/
│   │   ├── register/
│   │   ├── pages/
│   │   │   ├── favorites/
│   │   │   ├── matching/
│   │   │   ├── movie-details/
│   │   │   └── profile/
│   │   ├── models/
│   │   ├── services/
│   │   └── app.routes.ts
│   ├── assets/
│   ├── environments/
│   ├── theme/
│   └── index.html
├── screenshots/
├── package.json
└── README.md
```

## 👩‍💻 Contributors

| | |
|:---:|:---:|
| **Ahlem Ben Abdallah** | **Islem Labidi** |

## 🎓 Academic Project

CineMatch is an academic development project built to explore modern web technologies, movie discovery, user management, and personalized matching.

---

<div align="center">

**Made with ❤️ and a passion for cinema.**

*Discover your next movie. Find your CineMatch! 🍿*

</div>