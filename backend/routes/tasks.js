const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const DayData = require('../models/DayData');
const { GoogleGenAI } = require('@google/genai');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_12345';

// Middleware to authenticate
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

// Get all tasks for user
router.get('/', auth, async (req, res) => {
  try {
    const data = await DayData.find({ userId: req.userId });
    const formattedData = {};
    data.forEach(d => {
      formattedData[d.date] = { tasks: d.tasks, links: d.links, aiInsight: d.aiInsight };
    });
    res.json(formattedData);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update or create data for a specific date
router.post('/:date', auth, async (req, res) => {
  try {
    const { date } = req.params;
    const { tasks, links } = req.body;

    let dayData = await DayData.findOne({ userId: req.userId, date });
    
    if (dayData) {
      dayData.tasks = tasks;
      dayData.links = links;
    } else {
      dayData = new DayData({ userId: req.userId, date, tasks, links });
    }
    
    await dayData.save();
    res.json(dayData);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// AI Summary Generation
router.post('/:date/ai', auth, async (req, res) => {
  try {
    const { date } = req.params;
    const dayData = await DayData.findOne({ userId: req.userId, date });
    
    if (!dayData || dayData.tasks.length === 0) {
      return res.status(400).json({ error: 'No tasks found for this date to summarize.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const taskText = dayData.tasks.map(t => `- ${t.text} (Completed: ${t.completed})`).join('\n');
    
    const prompt = `Analyze the following tasks for the date ${date}:
${taskText}

Provide a JSON response with the following structure:
{
  "summary": "A short 1-2 sentence summary of the day's tasks and completion status.",
  "suggestedActions": ["Action 1", "Action 2"],
  "improvements": ["Improvement 1", "Improvement 2"]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const aiOutput = JSON.parse(response.text);

    dayData.aiInsight = aiOutput;
    await dayData.save();

    res.json(dayData.aiInsight);
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ error: 'Failed to generate AI insight.' });
  }
});

module.exports = router;
