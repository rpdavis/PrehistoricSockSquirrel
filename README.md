# Prehistoric Sock Squirrel

A comic website built with Vue 3 and Firebase, inspired by [The Oatmeal](https://theoatmeal.com/). Admin users can upload comics; visitors can browse and subscribe.

## Features

- **Home** – Latest comics grid
- **Comics** – Full comic list with thumbnails
- **Subscribe** – Email signup for notifications
- **Admin** – Upload comics (requires Firebase Auth)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Firebase configuration

Firebase is already configured for project `prehistoric-sock-squirrel`. Ensure you have:

- **Firestore** – Create database in Firebase Console
- **Storage** – Enable in Firebase Console
- **Authentication** – Enable Email/Password in Firebase Console

### 3. Deploy Firestore and Storage rules

```bash
firebase deploy --only firestore
firebase deploy --only storage
```

### 4. Create an admin user

1. In Firebase Console → Authentication → Users, add a user with email/password
2. Any authenticated user can upload comics (Firestore rules allow `request.auth != null`)

### 5. Run locally

```bash
npm run dev
```

### 6. Build and deploy to Firebase Hosting

```bash
npm run build
firebase deploy
```

## Project structure

```
src/
├── firebase.js       # Firebase init
├── main.js
├── App.vue
├── router/
├── views/
│   ├── HomeView.vue
│   ├── ComicsView.vue
│   ├── ComicDetailView.vue
│   ├── SubscribeView.vue
│   └── admin/
│       └── AdminView.vue
```

## Firestore collections

- **comics** – `title`, `description`, `slug`, `coverUrl`, `imageUrls[]`, `createdAt`
- **subscribers** – `email`, `createdAt`
