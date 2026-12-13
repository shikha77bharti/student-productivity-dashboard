const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { startCronJobs } = require('./services/cronJob');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/student-dashboard')
  .then(() => {
    console.log('MongoDB connected');
    startCronJobs();
  })
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/orgs', require('./routes/orgs'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/invites', require('./routes/invites'));
app.use('/api/manager', require('./routes/manager'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
