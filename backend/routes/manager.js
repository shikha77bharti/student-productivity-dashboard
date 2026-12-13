const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const Team = require('../models/Team');
const DayData = require('../models/DayData');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_12345';
const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token, authorization denied' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token is not valid' });
  }
};

const checkManagerAccess = async (req, res, next) => {
  const { orgId, memberId } = req.params;
  try {
    const org = await Organization.findById(orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    
    // Allow if requester is Org Admin
    let hasAccess = org.members.some(m => m.userId.toString() === req.userId && m.role === 'admin');
    
    // Or if requester is Owner of a Team that the member is in
    if (!hasAccess) {
        const teams = await Team.find({ orgId, ownerId: req.userId, members: memberId });
        if (teams.length > 0) hasAccess = true;
    }
    
    if (!hasAccess) return res.status(403).json({ error: 'Access denied. You must be an Org Admin or Team Owner.' });
    next();
  } catch (e) {
    res.status(500).json({ error: 'Server error checking access' });
  }
};

// Get member tasks for a date
router.get('/orgs/:orgId/members/:memberId/tasks/:date', auth, checkManagerAccess, async (req, res) => {
  try {
    const { memberId, date } = req.params;
    let dayData = await DayData.findOne({ userId: memberId, date });
    if (!dayData) {
        // Return empty structure if no tasks exist
        return res.json({ tasks: [], links: [], aiInsight: null });
    }
    res.json(dayData);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign task to member for a date
router.post('/orgs/:orgId/members/:memberId/tasks/:date', auth, checkManagerAccess, async (req, res) => {
  try {
    const { memberId, date } = req.params;
    const { text } = req.body;
    
    let dayData = await DayData.findOne({ userId: memberId, date });
    if (!dayData) {
        dayData = new DayData({ userId: memberId, date, tasks: [], links: [] });
    }
    
    dayData.tasks.push({
        id: Date.now() + Math.random().toString(),
        text,
        completed: false,
        assignedBy: req.userId,
        assignedTo: memberId
    });
    
    await dayData.save();
    res.json(dayData);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
