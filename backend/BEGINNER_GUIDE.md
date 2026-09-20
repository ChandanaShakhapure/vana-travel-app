# 🎓 The Vana Backend Beginner's Guide

Welcome! If you have **never learned backend development before**, this guide was written specifically for you.

By the end of this guide, you will understand:
1. How a web application talks to a backend server.
2. What happens inside the backend at every step of a request.
3. How Vana manages trips, places, and memories.
4. Exactly how authentication and login work step-by-step.

---

## 🌟 The Big Picture: Client vs. Server

Think of a web application like a restaurant:

- **The Frontend (Client)** is the dining room. It has pretty tables, menus, decorations, and silverware. The customer (user) sits here and clicks buttons, views pictures, and fills out forms.
- **The Backend (Server)** is the kitchen. The customer never walks into the kitchen directly. Instead, they place an order, the kitchen prepares the meal according to strict recipes, and a waiter brings the finished dish back to the table.
- **The Database (MongoDB)** is the refrigerator/pantry. It is where raw ingredients (user profiles, trip plans, photos) are kept safe in organized shelves.

---

## 🔄 The 7-Step Journey of a Request

Every action in Vana follows this circular path:

```
Frontend (User clicks "Create Trip")
   ↓
Route (Directs request to the right place)
   ↓
Controller (The chef who prepares the logic)
   ↓
Model (The recipe / blueprint)
   ↓
MongoDB (The database storage)
   ↓
Controller (Inspects result and wraps it in a response)
   ↓
Response to Frontend (Delivers data back to user)
```

Let's explore each step in detail using a real Vana example.

---

## 🌲 Example: Creating a Trip to "Munnar, Kerala"

Imagine a traveler named Sarah is using Vana. She types into a form:
- **Title**: *"Monsoon Retreat"*
- **Destination**: *"Munnar, Kerala"*
- **Start Date**: *"2026-10-01"*
- **End Date**: *"2026-10-05"*
- **Mood**: *"Peaceful & Rainy"*

Sarah clicks **"Save Trip"**. Here is what happens under the hood:

---

### Step 1: Frontend Sends the Request
The frontend bundles Sarah's input into a JSON object and sends an HTTP `POST` request over the internet to:
`http://localhost:5000/api/trips`

Along with the data, the frontend includes Sarah's digital pass (**JWT Token**) in the HTTP headers so the backend knows this request is from Sarah.

---

### Step 2: Route Catches the Request (`routes/tripRoutes.js`)
When the request reaches our server, `server.js` directs anything starting with `/api/trips` to `routes/tripRoutes.js`.

The route file acts like an airport signpost:
```javascript
// routes/tripRoutes.js
router.route('/')
  .post(createTrip);
```
It says: *"If an incoming request is a POST to '/', send it directly to the createTrip function!"*

Before reaching `createTrip`, Sarah's request passes through `authMiddleware.protect`. The middleware checks Sarah's token, confirms she is logged in, and attaches her user profile to `req.user`.

---

### Step 3: Controller Handles the Logic (`controllers/tripController.js`)
Now the `createTrip` controller takes over. The controller is the "brain":
1. It checks if Sarah provided all required fields (title, destination, dates).
2. It checks that the end date is not earlier than the start date (you cannot finish a trip before it starts!).
3. If anything is wrong, it immediately responds with an error code (`400 Bad Request`).
4. If everything looks good, it prepares to save the trip.

---

### Step 4: Model Validates the Blueprint (`models/Trip.js`)
The controller calls:
```javascript
Trip.create({
  user: req.user._id,
  title: "Monsoon Retreat",
  destination: "Munnar, Kerala",
  startDate: new Date("2026-10-01"),
  endDate: new Date("2026-10-05"),
  moodTag: "Peaceful & Rainy",
  status: "planned"
});
```

Before saving, Mongoose checks `models/Trip.js` to ensure the data adheres to the rules:
- Is `title` a String? Yes.
- Is `user` an ObjectId? Yes.
- Did the custom date validator pass? Yes.

---

### Step 5: MongoDB Saves the Document
Mongoose sends a command to MongoDB Atlas. MongoDB creates a new document in the `trips` collection, gives it a unique `_id` (like `65f1a9b2c8e4...`), and adds `createdAt` and `updatedAt` timestamps.

---

### Step 6: Controller Receives the Saved Trip
MongoDB returns the saved document back to Mongoose and into our controller.

The controller prepares a clean HTTP response:
```javascript
return res.status(201).json({
  success: true,
  message: 'Trip created successfully',
  data: trip
});
```
- `201` is the standard HTTP status code meaning *"Created"*.
- `json(...)` turns the JavaScript object into a JSON string that any frontend can understand.

---

### Step 7: Response Arrives at the Frontend
Sarah's browser receives the `201 Created` status along with the new trip's details. The frontend adds the new trip card to Sarah's dashboard with a nice animation. Sarah smiles!

---

## 🔐 Deep Dive: A Simple Login Example Step-by-Step

Authentication can feel intimidating for beginners. Let's break down exactly what happens when Sarah logs in:

```
Sarah enters: sarah@example.com / secret123
                  │
                  ▼
         POST /api/auth/login
                  │
                  ▼
         routes/authRoutes.js
                  │
                  ▼
      controllers/authController.js
                  │
                  ├── 1. Check if email exists in MongoDB
                  │
                  ├── 2. Compare password with bcrypt
                  │
                  └── 3. Generate JWT Token
                  │
                  ▼
     Response: { success: true, token: "eyJhbGciOi...", user: {...} }
                  │
                  ▼
         Frontend stores token in localStorage
```

### 1. The Password Security Problem
Why can't we just store passwords like `"secret123"` in the database?
Because if an unauthorized person ever gains access to the database, they could read everyone's password!

### 2. The Solution: Hashing with Bcrypt
When Sarah registered, we ran:
```javascript
const salt = await bcrypt.genSalt(10);
const hashedPassword = await bcrypt.hash("secret123", salt);
```
This turns `"secret123"` into a jumbled string like:
`$2a$10$e8K7bZ1WvL5xQp9yO2m1I.u7V8r3f9zX6k`

This process is **one-way**. You can never turn the hash back into `"secret123"`.

### 3. Comparing Passwords on Login
When Sarah logs in, she types `"secret123"`. The controller does NOT decrypt the saved password. Instead, it asks bcrypt:
```javascript
const isMatch = await bcrypt.compare("secret123", user.password);
```
Bcrypt hashes `"secret123"` with Sarah's unique salt and checks if it produces the exact same scramble. If it does, we know Sarah typed the correct password!

### 4. Issuing the JWT "Wristband"
Once the password matches, the server creates a **JSON Web Token (JWT)**:
```javascript
const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
  expiresIn: '7d'
});
```
- This token contains Sarah's user ID.
- It is digitally signed using a secret key known only to our server (`JWT_SECRET`).
- The token is valid for 7 days.

### 5. Using the Token on Future Requests
Sarah's browser saves this token. Whenever she visits `/api/trips`, her browser automatically includes:
```http
Authorization: Bearer eyJhbGciOi...
```
The server checks the signature. If it is valid, the server knows: *"This is Sarah, and she has permission to view her trips."*

---

## 🛡️ Why Ownership Checks Matter

Imagine two users:
- **Sarah** (User ID: `65001`)
- **David** (User ID: `65002`)

Sarah creates a trip with ID `99999`.

What if David opens his browser console and sends a request:
`DELETE /api/trips/99999`?

If our backend only did `Trip.findByIdAndDelete(req.params.id)`, David would successfully delete Sarah's vacation plan! That would be a major security failure.

### How Vana Prevents This:
In `controllers/tripController.js`:
```javascript
// 1. Fetch the trip
const trip = await Trip.findById(req.params.id);

// 2. Compare the owner's ID with the logged-in user's ID
if (trip.user.toString() !== req.user._id.toString()) {
  return res.status(403).json({
    success: false,
    message: 'Not authorized to delete this trip'
  });
}

// 3. Only delete if the user is truly the owner!
await trip.deleteOne();
```

Because `req.user._id` comes from the cryptographically verified JWT, David can never pretend to be Sarah.

---

## 📦 How Places Inherit Ownership From Trips

In Vana, places do not store a direct `user` field. Instead, they store a `trip` field:
```
[User: Sarah] ──owns──> [Trip: Munnar] ──contains──> [Place: Tea Museum]
```

When someone wants to edit or delete the *"Tea Museum"*:
1. `placeController.js` looks up the place.
2. It looks up the place's parent trip.
3. It checks if `parentTrip.user` matches `req.user._id`.

---

## 👑 Role-Based Access Control: Admins vs. Regular Users

Not all users in an application have the same permissions. In Vana:
- **Regular Travelers (`role: "user"`)**: Can only see, create, and manage their own trips and places.
- **Platform Administrators (`role: "admin"`)**: Need platform-wide visibility (like viewing all registered users and seeing all planned trips) to monitor system health and support users.

### The Two Checkpoints: Authentication vs. Authorization

When an admin visits `/api/admin/users`, they pass through **two checkpoints**:

```
[ Request arrives with JWT Token ]
             ↓
[ Checkpoint 1: authMiddleware.protect ]
  - Question: "Who are you?"
  - Verifies the JWT token and loads user from MongoDB into req.user.
  - If token is missing/invalid → Stops with 401 Unauthorized.
             ↓
[ Checkpoint 2: adminMiddleware.adminOnly ]
  - Question: "What are you allowed to do?"
  - Checks if req.user.role === 'admin'.
  - If user is a regular traveler (role: 'user') → Stops with 403 Forbidden ("Admin access required").
             ↓
[ Controller: adminController.getAllUsers ]
  - Fetches users from MongoDB with .select('-password').
  - Sends back the user list safely with NO passwords or hashes!
```

### Why Public Registration Cannot Create Admins
If anyone could send `{"role": "admin"}` to `/api/auth/register`, anyone could give themselves administrator privileges!
To stop this, our `register` controller explicitly sets `role: 'user'`, completely ignoring any `role` sent in public registration requests.

### How the First Admin Account is Born (`POST /api/admin/setup`)
To create the very first admin account safely, we use a secret setup key stored in the server's private `.env` file (`ADMIN_SETUP_SECRET`).
Only someone with direct access to the server configuration can provide this secret key to initialize or promote an admin account.

---

## ⚠️ How Errors are Handled (`middleware/errorHandler.js`)

In coding, errors will happen:
- A user enters a broken ID: `/api/trips/abc-not-an-id`
- A user tries to register with an email already taken.
- A user uploads a file larger than 5MB.

Instead of crashing the server or displaying raw technical errors, our centralized error handler translates them into helpful messages:

| Error Type | What Happened | Friendly Response |
|---|---|---|
| `CastError` | Invalid MongoDB ID string format | `404: Resource not found with id: ...` |
| `11000` | Duplicate email address | `400: Duplicate value entered for email...` |
| `ValidationError` | Missing required field | `400: Please provide a trip title` |
| `MulterError` | Uploaded file too large | `400: File size is too large. Maximum allowed is 5MB.` |

---

## 📚 Beginner's Backend Glossary

| Term | What it means |
|---|---|
| **HTTP Method (Verb)** | The action being requested: `GET` (read), `POST` (create), `PUT` (full replace), `PATCH` (partial update), `DELETE` (remove). |
| **Status Code** | A 3-digit number indicating the outcome: `200` (OK), `201` (Created), `400` (Bad Request), `401` (Unauthorized), `403` (Forbidden), `404` (Not Found), `500` (Server Error). |
| **Request Headers** | Extra metadata sent with a request (like content type or the `Authorization: Bearer <token>` header). |
| **Request Body (`req.body`)** | The data payload sent by the frontend (for example, title, destination, dates). |
| **Route Parameters (`req.params`)** | Dynamic values placed directly in the URL (e.g. `/api/trips/:id` where `:id` is captured in `req.params.id`). |
| **Query Parameters (`req.query`)** | Optional filters added to the end of a URL (e.g. `/api/places?tripId=123` captured in `req.query.tripId`). |
| **Async / Await** | JavaScript syntax that lets your program wait for long tasks (like reading from a database across the internet) without locking up the entire server. |
| **Mongoose Model** | A JavaScript class that provides helper functions (`find`, `create`, `findById`, `save`, `deleteOne`) to interact with MongoDB collections. |

---

## 🎉 Congratulations!

You now understand the fundamental architecture of modern backend web applications. Every file in `backend/` was crafted to follow these exact principles!
