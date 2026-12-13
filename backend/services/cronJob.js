const cron = require('node-cron');
const Team = require('../models/Team');
const DayData = require('../models/DayData');
const User = require('../models/User');
const { GoogleGenAI } = require('@google/genai');
const { sendDailySummaryEmail } = require('./emailService');

const startCronJobs = () => {
  // Run every day at 18:00 (6 PM)
  cron.schedule('0 18 * * *', async () => {
    console.log('Running daily AI summary cron job...');
    
    if (!process.env.GEMINI_API_KEY) {
      console.log('No GEMINI_API_KEY found, skipping cron job.');
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const todayDateStr = new Date().toISOString().split('T')[0];

      const teams = await Team.find().populate('ownerId', 'email name');
      
      for (const team of teams) {
        if (!team.ownerId || !team.ownerId.email) continue;

        // Fetch DayData for all team members for today
        const memberData = await DayData.find({
          userId: { $in: team.members },
          date: todayDateStr
        }).populate('userId', 'name');

        if (memberData.length === 0) continue;

        let combinedTasksText = '';
        memberData.forEach(md => {
          combinedTasksText += `\nTasks for ${md.userId.name}:\n`;
          md.tasks.forEach(t => {
            combinedTasksText += `- ${t.text} (Completed: ${t.completed})\n`;
          });
        });

        if (!combinedTasksText.trim()) continue;

        const prompt = `Analyze the following tasks for the team "${team.name}" for today (${todayDateStr}):
${combinedTasksText}

Provide a JSON response with the following structure:
{
  "summary": "A short 2-3 sentence executive summary of the team's overall progress today.",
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

        await sendDailySummaryEmail(
          team.ownerId.email, 
          team.name, 
          aiOutput.summary, 
          aiOutput.suggestedActions, 
          aiOutput.improvements
        );
      }
    } catch (e) {
      console.error('Error in cron job:', e);
    }
  });
};

module.exports = { startCronJobs };
