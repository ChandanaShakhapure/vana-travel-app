# 🌿 Vana — Backend API & Beginner Reference

Welcome to the backend of **Vana**, a calm, nature-inspired travel planner and travel memory application.

This README is designed to be accessible and clear **even if you have never written a line of backend code before**.

---

## 📖 Table of Contents

1. [What is a Backend?](#what-is-a-backend)
2. [The Core Technologies (In Plain English)](#the-core-technologies-in-plain-english)
3. [Key Concepts: Routes, Controllers, Models, and Middleware](#key-concepts-routes-controllers-models-and-middleware)
4. [Backend Folder Structure](#backend-folder-structure)
5. [How a Request Travels Through the Backend](#how-a-request-travels-through-the-backend)
6. [How Authentication Works (In Simple Language)](#how-authentication-works-in-simple-language)
7. [How Data is Connected: Relationships in Vana](#how-data-is-connected-relationships-in-vana)
   - [How Trips Belong to Users](#how-trips-belong-to-users)
   - [How Places Belong to Trips](#how-places-belong-to-trips)
8. [How Image Uploads Work](#how-image-uploads-work)
9. [How to Start the Backend Locally](#how-to-start-the-backend-locally)
10. [How to Check the Health Endpoint](#how-to-check-the-health-endpoint)
11. [Complete API Endpoints Reference](#complete-api-endpoints-reference)

---

## 1. What is a Backend?

When you use an app on your phone or computer (the **frontend**):
- You see buttons, cards, animations, and forms.
- But your browser cannot safely hold user passwords, store thousands of trips, or talk directly to private databases.

The **backend** is the server engine running behind the scenes:
- It listens for requests from the frontend over the internet.
- It verifies user identity and permissions.
- It safely reads and writes data in the database.
- It sends back structured responses (usually in JSON format).

---

## 2. The Core Technologies (In Plain English)

| Technology | What it does | Real-world Analogy |
|---|---|---|
| **Node.js** | Runs JavaScript outside of a web browser on your computer or server. | The electricity that powers the entire workshop. |
| **Express.js** | A web framework that makes it easy to receive HTTP requests (GET, POST, etc.) and send back responses. | The reception desk and hallways directing visitors where to go. |
| **MongoDB** | A NoSQL database that stores data as flexible, JSON-like records called "documents". | The digital filing cabinet where all information is stored. |
| **Mongoose** | An Object Data Modeling (ODM) library for MongoDB and Node.js. It sets rules (schemas) for what can be saved. | The strict form inspector ensuring every paper in the filing cabinet is filled out properly. |
| **JSON Web Token (JWT)** | A secure, encrypted string that proves a user's identity after they log in. | A digital concert wristband that lets you into VIP areas without asking for your ID again. |
| **Bcryptjs** | A library that scrambles (hashes) passwords using one-way mathematical algorithms. | A paper shredder with a magic lock: you can verify a key fits, but you can never reconstruct the original password from the shreds. |
| **Multer** | Middleware for handling file uploads (`multipart/form-data`). | The mail sorting room that accepts packages (photos) and places them on disk. |

---

## 3. Key Concepts: Routes, Controllers, Models, and Middleware

To keep code clean and organized, backend applications use a pattern called **MVC (Model-View-Controller)**. In an API, the "View" is the JSON sent back to the frontend:

### 🚦 Routes (`routes/`)
Routes are traffic signposts. They define the URL paths and HTTP methods:
- `POST /api/auth/login` → Send to `authController.login`
- `GET /api/trips` → Send to `tripController.getTrips`

### 🧠 Controllers (`controllers/`)
Controllers are the "brains" of the application. They contain the business logic:
- Check if inputs are valid.
- Query or update the database via Models.
- Check permissions and ownership.
- Send back the final HTTP response (e.g., 200 OK, 201 Created, 400 Bad Request).

### 📐 Models (`models/`)
Models are the "blueprints" for your data. They define:
- What fields exist (e.g., `title`, `destination`, `startDate`).
- Data types (String, Date, Boolean, ObjectId).
- Validation rules (e.g., `minlength: 6`, `required: true`).

### 🛡️ Middleware (`middleware/`)
Middleware are functions that run **between** when a request arrives and when the controller handles it:
- **`authMiddleware.js`**: Checks the user's JWT token. If valid, lets them pass; if missing or invalid, stops them.
- **`adminMiddleware.js`**: Checks if the authenticated user has the `admin` role. Returns HTTP 403 if they are a regular user.
- **`uploadMiddleware.js`**: Intercepts uploaded photo files, checks file types and sizes, and saves them to disk.
- **`errorHandler.js`**: Catches any errors that occur and translates them into clean, friendly error messages.

---

## 4. Backend Folder Structure

```
backend/
├── config/
│   └── db.js                 # Database connection logic (connects to MongoDB Atlas)
├── controllers/
│   ├── authController.js     # Logic for user registration and login
│   ├── adminController.js    # Logic for admin dashboard (all users, all trips, admin setup)
│   ├── tripController.js     # Logic for creating, viewing, updating, and deleting trips
│   └── placeController.js    # Logic for managing places and marking them visited
├── middleware/
│   ├── authMiddleware.js     # Security guard: verifies JWT tokens on private routes
│   ├── adminMiddleware.js    # Role guard: verifies user.role === 'admin'
│   ├── errorHandler.js       # Centralized error translator and JSON responder
│   └── uploadMiddleware.js   # Multer file upload setup (stores photos safely)
├── models/
│   ├── User.js               # Blueprint for user accounts (name, email, hashed password, role)
│   ├── Trip.js               # Blueprint for travel trips (title, destination, dates, mood)
│   └── Place.js              # Blueprint for places within a trip (name, visited, photo)
├── routes/
│   ├── authRoutes.js         # URL definitions for /api/auth
│   ├── adminRoutes.js        # URL definitions for /api/admin (users, trips, setup)
│   ├── tripRoutes.js         # URL definitions for /api/trips
│   └── placeRoutes.js        # URL definitions for /api/places
├── uploads/
│   └── .gitkeep              # Folder on disk where uploaded travel photos are stored
├── .env.example              # Sample template showing needed environment variables
├── .gitignore                # Tells Git to ignore sensitive files (.env) and photos
├── BEGINNER_GUIDE.md         # Step-by-step teaching guide with visual request flow
├── package.json              # Project settings, scripts, and installed packages
├── README.md                 # This documentation file
└── server.js                 # Main entrypoint: starts Express and listens for requests
```

---

## 5. How a Request Travels Through the Backend

Whenever the frontend communicates with the backend, the request follows a clear, predictable journey:

```
[ Frontend (Browser / App) ]
           │
           │  1. Sends HTTP Request (e.g. POST /api/trips with JSON body and JWT Header)
           ▼
[ server.js (Main Door) ]
           │
           │  2. Applies global middleware: CORS, JSON parsing, Static file setup
           ▼
[ routes/tripRoutes.js (Signpost) ]
           │
           │  3. Checks URL path: matches POST /api/trips
           ▼
[ middleware/authMiddleware.js (Security Guard) ]
           │
           │  4. Validates JWT wristband, loads user into req.user, calls next()
           ▼
[ controllers/tripController.js (The Brains) ]
           │
           │  5. Validates trip dates and calls Trip.create(...)
           ▼
[ models/Trip.js + MongoDB Atlas (The Filing Cabinet) ]
           │
           │  6. Validates schema rules, saves record, and returns saved document
           ▼
[ controllers/tripController.js ]
           │
           │  7. Formats response: res.status(201).json({ success: true, data: trip })
           ▼
[ Frontend (Browser / App) ]
              Receives fresh trip data and displays it to the traveler!
```

---

## 6. How Authentication Works (In Simple Language)

Authentication is how the backend knows who you are and keeps your travel memories private:

1. **Registration (`POST /api/auth/register`)**:
   - The user supplies `name`, `email`, and `password`.
   - The backend scrambles the password using **bcrypt** (creates a secure hash).
   - The user record is saved in MongoDB with the hashed password.
   - The server creates a **JWT (token)** and returns it to the user.

2. **Login (`POST /api/auth/login`)**:
   - The user enters `email` and `password`.
   - The backend finds the user in MongoDB.
   - The backend uses `bcrypt.compare()` to check if the password matches the stored hash.
   - If correct, the backend creates and returns a signed **JWT token**.

3. **Accessing Protected Routes (e.g., `GET /api/trips`)**:
   - The frontend sends the token in the HTTP Header:
     ```http
     Authorization: Bearer <token_string>
     ```
   - `authMiddleware` decodes the token, extracts the user ID, loads the user from MongoDB, and sets `req.user`.
   - Downstream controllers can trust `req.user` to filter data specifically for that user.

---

## 7. How Data is Connected: Relationships in Vana

Vana structures data in a clean hierarchy:

```
[ User ]
   │  owns many
   ▼
[ Trip ]
   │  contains many
   ▼
[ Place ]
```

### How Trips Belong to Users
In `models/Trip.js`:
```javascript
user: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  required: true
}
```
- When a trip is created, we set `trip.user = req.user._id`.
- When fetching trips (`GET /api/trips`), we query: `Trip.find({ user: req.user._id })`.
- This ensures User A can **never** view, edit, or delete User B's trips!

### How Places Belong to Trips
In `models/Place.js`:
```javascript
trip: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Trip',
  required: true
}
```
- Each place belongs to a parent `Trip`.
- When updating or deleting a place, `placeController` first verifies that the logged-in user owns the parent trip (`getPlaceWithOwnershipCheck`).
- When a trip is deleted, `tripController` automatically deletes all places linked to that trip (cascading cleanup to avoid orphaned records).

---

## 8. How Image Uploads Work

In Vana, travel photos are **100% optional**. You can plan trips and track places with or without photos.

When a traveler does upload a photo:
1. The frontend sends a `PATCH` request to `/api/places/:id/visit` with `multipart/form-data`.
2. **Multer** (`middleware/uploadMiddleware.js`):
   - Verifies the file format (JPEG, PNG, WEBP, or GIF).
   - Verifies the size is under 5MB.
   - Saves the file into `backend/uploads/` with a unique timestamped name.
3. The controller updates the place:
   - Sets `visited = true`
   - Sets `visitedAt = new Date()`
   - Sets `imageUrl = /uploads/<filename>`
4. `server.js` serves the `/uploads` folder statically, so the frontend can display the photo at:
   `http://localhost:5000/uploads/<filename>`

---

## 9. How to Start the Backend Locally

### Step 1: Install Dependencies
Open your terminal, navigate into `backend/`, and install the required packages:
```bash
cd backend
npm install
```

### Step 2: Configure Environment Variables
Copy the example environment file:
- On Linux/macOS/Git Bash:
  ```bash
  cp .env.example .env
  ```
- On Windows PowerShell:
  ```powershell
  Copy-Item .env.example .env
  ```

Open `.env` and fill in your details:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/vana?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret_string_here
```

*(If you don't have a MongoDB Atlas URI yet, you can still start the server! It will display a friendly warning and allow you to test the health endpoint).*

### Step 3: Start the Server

**Development Mode** (automatically restarts when you edit files):
```bash
npm run dev
```

**Production Mode**:
```bash
npm start
```

When started, your terminal will display:
```
🌿 Vana backend server running on port 5000
📡 Health endpoint: http://localhost:5000/api/health
```

---

## 10. How to Check the Health Endpoint

To test that your backend is up and running:
1. Open your web browser.
2. Visit: `http://localhost:5000/api/health`
3. You should see this JSON response:
```json
{
  "success": true,
  "message": "Vana backend is running"
}
```

Or run this in your terminal:
```bash
curl http://localhost:5000/api/health
```

---

## 11. Complete API Endpoints Reference

### 🏥 System Health

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns status confirmation that the backend is alive |

---

### 🔑 Authentication (`/api/auth`)

| Method | Endpoint | Access | Body Parameters | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `name`, `email`, `password` | Register a new user and receive a JWT token |
| `POST` | `/api/auth/login` | Public | `email`, `password` | Login with credentials and receive a JWT token |

---

### 🗺️ Trips (`/api/trips`)
*All trip routes require header: `Authorization: Bearer <token>`*

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/trips` | Private | Retrieve all trips created by the logged-in user |
| `GET` | `/api/trips/:id` | Private | Retrieve a single trip by ID (verifies ownership) |
| `POST` | `/api/trips` | Private | Create a trip (`title`, `destination`, `startDate`, `endDate`, optional `moodTag`, `status`) |
| `PUT` | `/api/trips/:id` | Private | Update trip details (verifies ownership) |
| `DELETE` | `/api/trips/:id` | Private | Delete a trip and all its places (verifies ownership) |

---

### 📍 Places (`/api/places`)
*All place routes require header: `Authorization: Bearer <token>`*

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/places` | Private | Get all places for user (or filter by `?tripId=<id>`) |
| `POST` | `/api/places` | Private | Add a place stop (`trip`, `name`, optional `description` and `plannedDate` as `YYYY-MM-DD`; the date must fall within the trip) |
| `PUT` | `/api/places/:id` | Private | Update place details, including `plannedDate` (verifies ownership via parent trip and trip date range) |
| `DELETE` | `/api/places/:id` | Private | Delete a place (verifies ownership via parent trip) |
| `PATCH` | `/api/places/:id/visit` | Private | Mark place as visited; supports optional photo upload via form field `image` |

---

### 🛡️ Administration (`/api/admin`)
*Endpoints for Vana administrators to manage the platform and view platform metrics.*

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/admin/setup` | Protected | Create or promote the initial admin account using `ADMIN_SETUP_SECRET` |
| `GET` | `/api/admin/users` | Admin Only | View all registered users (passwords and hashes are strictly omitted) |
| `GET` | `/api/admin/trips` | Admin Only | View all trips across all users with populated user details |

#### How to Create the First Admin Account:
1. In your server's `.env` file, configure `ADMIN_SETUP_SECRET`:
   ```env
   ADMIN_SETUP_SECRET=my_super_secret_admin_key_12345
   ```
2. Send a `POST` request to `http://localhost:5000/api/admin/setup`:
   ```json
   {
     "adminSecret": "my_super_secret_admin_key_12345",
     "name": "Platform Admin",
     "email": "admin@vana.com",
     "password": "strongPassword123"
   }
   ```
3. The server will respond with `201 Created` (or `200 OK` if promoting an existing user) and issue an admin JWT token.
4. Use this token in the header `Authorization: Bearer <token>` to access `/api/admin/users` and `/api/admin/trips`.

---

> [!TIP]
> For a deep-dive, step-by-step tutorial explaining how data flows through every file with concrete examples, read [BEGINNER_GUIDE.md](file:///c:/Users/Chandana%20Shakhapure/OneDrive/Desktop/vana-travel-app/backend/BEGINNER_GUIDE.md).
