const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const Team = require('../models/Team');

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
    const { name, orgId, ownerId } = req.body;
    
    const org = await Organization.findById(orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    
    // Only org admins can create teams
    const isOrgAdmin = org.members.some(m => m.userId.toString() === req.userId && m.role === 'admin');
    if (!isOrgAdmin) return res.status(403).json({ error: 'Only Organization Admins can create teams' });

    const team = new Team({
      name,
      orgId,
      ownerId: ownerId || req.userId,
      members: [ownerId || req.userId] // owner is a member
    });
    await team.save();
    
    // If the assigned owner is not in the org, add them
    if (ownerId && !org.members.some(m => m.userId.toString() === ownerId)) {
        org.members.push({ userId: ownerId, role: 'member' });
        await org.save();
    }
    
    res.json(team);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
