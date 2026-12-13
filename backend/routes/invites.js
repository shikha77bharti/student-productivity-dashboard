const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Invitation = require('../models/Invitation');
const Organization = require('../models/Organization');
const Team = require('../models/Team');
const User = require('../models/User');
const { sendInviteEmail } = require('../services/emailService');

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
    const { toEmail, orgId, teamId } = req.body;
    
    const org = await Organization.findById(orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    
    // Check permission (must be org admin, or team owner if inviting to team)
    let hasPermission = false;
    if (org.members.some(m => m.userId.toString() === req.userId && m.role === 'admin')) hasPermission = true;
    let team = null;
    if (teamId) {
        team = await Team.findById(teamId);
        if (team && team.ownerId.toString() === req.userId) hasPermission = true;
    }
    
    if (!hasPermission) return res.status(403).json({ error: 'Permission denied to send invites' });

    const invite = new Invitation({
      fromUser: req.userId,
      toEmail,
      orgId,
      teamId
    });
    await invite.save();
    
    // Get inviter details
    const inviter = await User.findById(req.userId);
    
    // Send email
    await sendInviteEmail(toEmail, inviter.name, org.name, team ? team.name : null);
    
    res.json(invite);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/pending', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const invites = await Invitation.find({ toEmail: user.email, status: 'pending' })
      .populate('fromUser', 'name email')
      .populate('orgId', 'name')
      .populate('teamId', 'name');
    res.json(invites);
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/accept', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const invite = await Invitation.findById(req.params.id);
    if (!invite || invite.toEmail !== user.email || invite.status !== 'pending') {
        return res.status(400).json({ error: 'Invalid invite' });
    }

    invite.status = 'accepted';
    await invite.save();

    // Add to org
    const org = await Organization.findById(invite.orgId);
    if (org && !org.members.some(m => m.userId.toString() === req.userId)) {
        org.members.push({ userId: req.userId, role: 'member' });
        await org.save();
    }
    
    // Add to team
    if (invite.teamId) {
        const team = await Team.findById(invite.teamId);
        if (team && !team.members.includes(req.userId)) {
            team.members.push(req.userId);
            await team.save();
        }
    }
    
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/reject', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const invite = await Invitation.findById(req.params.id);
    if (!invite || invite.toEmail !== user.email || invite.status !== 'pending') {
        return res.status(400).json({ error: 'Invalid invite' });
    }

    invite.status = 'rejected';
    await invite.save();
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
