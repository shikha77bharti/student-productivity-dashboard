const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const Team = require('../models/Team');
const User = require('../models/User');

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

router.post('/', auth, async (req, res) => {
  try {
    const { name } = req.body;
    const org = new Organization({
      name,
      ownerId: req.userId,
      members: [{ userId: req.userId, role: 'admin' }]
    });
    await org.save();
    res.json(org);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const orgs = await Organization.find({ 'members.userId': req.userId }).populate('ownerId', 'name email').populate('members.userId', 'name email title');
    res.json(orgs);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all teams and members for a specific org
router.get('/:orgId/details', auth, async (req, res) => {
  try {
    const org = await Organization.findById(req.params.orgId).populate('ownerId', 'name email').populate('members.userId', 'name email title');
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    
    // Check access
    if (!org.members.some(m => m.userId._id.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const teams = await Team.find({ orgId: req.params.orgId }).populate('ownerId', 'name email').populate('members', 'name email title');
    res.json({ org, teams });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
