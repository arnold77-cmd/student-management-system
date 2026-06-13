# 🎓 EduTrack - Student Management System

A full-stack Student Management System built using HTML, CSS, JavaScript, Node.js, Express.js, MongoDB Atlas, Netlify, and Render.

## 🚀 Live Demo

Frontend:
https://papaya-druid-b8c04a.netlify.app

Backend API:
https://student-management-system-u8zl.onrender.com

---

## 📌 Features

- Add Students
- View Student Records
- Delete Students
- Search Students
- Department Statistics
- Average Age Calculation
- Real-time Dashboard
- Responsive UI
- MongoDB Atlas Integration
- REST API Architecture

---

## 🛠️ Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript (ES6)

### Backend
- Node.js
- Express.js

### Database
- MongoDB Atlas
- Mongoose

### Deployment
- Netlify (Frontend)
- Render (Backend)

---

## 📂 Project Structure

```bash
student-management-system/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── backend/
│   ├── config/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/arnold77-cmd/student-management-system.git
cd student-management-system
```

### Backend Setup

```bash
cd backend
npm install
```

Create `.env`

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

Start Server

```bash
npm start
```

or

```bash
node server.js
```

---

### Frontend Setup

Update API URL in:

```javascript
const API_URL = "https://student-management-system-u8zl.onrender.com/api/students";
```

Run:

```bash
Open frontend/index.html
```

or

```bash
Live Server
```

---

## 📡 API Endpoints

### Get All Students

```http
GET /api/students
```

### Add Student

```http
POST /api/students
```

Request Body

```json
{
  "name": "Arnold",
  "age": 21,
  "department": "AIML"
}
```

### Delete Student

```http
DELETE /api/students/:id
```

### Update Student

```http
PUT /api/students/:id
```

---

## 📷 Screenshots

### Dashboard

- Total Students
- Departments Count
- Average Age
- Student Records Table

---

## 🔒 Environment Variables

Never upload:

```bash
.env
node_modules
```

Add to `.gitignore`

```gitignore
node_modules/
.env
```

---

## 👨‍💻 Author

Arnold Christopher

GitHub:
https://github.com/arnold77-cmd

---

## ⭐ Future Enhancements

- Authentication & Authorization
- Student Profile Images
- Export to Excel/PDF
- Attendance Management
- Analytics Dashboard
- Admin Panel
- Role-Based Access Control

---

## 📜 License

This project is developed for learning and portfolio purposes.
