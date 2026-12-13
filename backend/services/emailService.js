const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY || 'default_key');

const sendDailySummaryEmail = async (toEmail, teamName, summary, actions, improvements) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.log('Skipping email send: RESEND_API_KEY not configured.');
      return;
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
        <h2 style="color: #4F46E5;">Daily Team Report: ${teamName}</h2>
        <p style="font-size: 16px; color: #333;">Here is the AI-generated summary of your team's progress today.</p>
        
        <div style="background-color: #f9fafb; padding: 15px; border-left: 4px solid #4F46E5; margin-bottom: 20px;">
          <h3 style="margin-top: 0; color: #111;">Summary</h3>
          <p style="color: #555; font-style: italic;">"${summary}"</p>
        </div>

        <h3 style="color: #4F46E5;">🚀 Suggested Actions</h3>
        <ul>
          ${actions.map(a => `<li style="color: #333; margin-bottom: 5px;">${a}</li>`).join('')}
        </ul>

        <h3 style="color: #D97706;">📈 Areas for Improvement</h3>
        <ul>
          ${improvements.map(i => `<li style="color: #333; margin-bottom: 5px;">${i}</li>`).join('')}
        </ul>

        <p style="font-size: 12px; color: #888; margin-top: 30px; text-align: center;">
          Sent automatically by Student Dashboard AI
        </p>
      </div>
    `;

    await resend.emails.send({
      from: 'Student Dashboard AI <onboarding@resend.dev>',
      to: toEmail,
      subject: `Daily AI Summary for ${teamName}`,
      html: html
    });
    console.log(`Email sent to ${toEmail}`);
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

const sendInviteEmail = async (toEmail, inviterName, orgName, teamName) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.log('Skipping email send: RESEND_API_KEY not configured.');
      return;
    }

    const teamText = teamName ? ` and the team <strong>${teamName}</strong>` : '';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
        <h2 style="color: #4F46E5;">You've been invited!</h2>
        <p style="font-size: 16px; color: #333;">
          <strong>${inviterName}</strong> has invited you to join the organization <strong>${orgName}</strong>${teamText}.
        </p>
        
        <p style="color: #555; margin-bottom: 30px;">
          Log in to your Student Dashboard to accept this invitation and start collaborating!
        </p>

        <a href="http://localhost:5173" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
          Go to Dashboard
        </a>

        <p style="font-size: 12px; color: #888; margin-top: 40px; text-align: center;">
          Sent automatically by Student Dashboard
        </p>
      </div>
    `;

    await resend.emails.send({
      from: 'Student Dashboard <onboarding@resend.dev>',
      to: toEmail,
      subject: `Invitation to join ${orgName}`,
      html: html
    });
    console.log(`Invite email sent to ${toEmail}`);
  } catch (error) {
    console.error('Error sending invite email:', error);
  }
};

module.exports = { sendDailySummaryEmail, sendInviteEmail };
