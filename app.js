const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Getting routes config
const userRoutes = require('./routes/userRoutes');
const goalRoutes = require('./routes/goalRoutes');
const taskRoutes = require('./routes/taskRoutes');

// Creating server
const app = express();

app.use(cors());

// Applying middleware and security to all routes
app.use(express.json());
app.use(helmet());

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/tasks", taskRoutes);

// Serve frontend
const frontendPath = path.join(__dirname, 'GoalTrack_Frontend', 'dist');
app.use(express.static(frontendPath));
app.get('*path', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

module.exports = app;
