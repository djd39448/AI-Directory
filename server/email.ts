import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;

  if (!host || !user || !pass || !from) return null;

  return {
    transporter: nodemailer.createTransport({
      host,
      port: port ? parseInt(port, 10) : 587,
      secure: port === "465",
      auth: { user, pass },
    }),
    from,
  };
}

export async function sendThankYouForReview(
  email: string,
  toolName: string
): Promise<void> {
  const config = getTransporter();
  if (!config) return;

  try {
    await config.transporter.sendMail({
      from: config.from,
      to: email,
      subject: `Thanks for reviewing ${toolName}!`,
      text: [
        `Hi there,`,
        ``,
        `Thank you for sharing your thoughts on ${toolName}. Your review helps others in our community discover the right AI tools for their needs.`,
        ``,
        `Your review is now pending approval and will appear on the listing shortly.`,
        ``,
        `Thanks again,`,
        `The AI Tools Directory Team`,
      ].join("\n"),
      html: `
        <p>Hi there,</p>
        <p>Thank you for sharing your thoughts on <strong>${toolName}</strong>. Your review helps others in our community discover the right AI tools for their needs.</p>
        <p>Your review is now pending approval and will appear on the listing shortly.</p>
        <p>Thanks again,<br>The AI Tools Directory Team</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send thank-you review email:", err);
  }
}

export async function sendSubmissionApproved(
  email: string,
  toolName: string
): Promise<void> {
  const config = getTransporter();
  if (!config) return;

  try {
    await config.transporter.sendMail({
      from: config.from,
      to: email,
      subject: `Your submission "${toolName}" has been approved!`,
      text: [
        `Hi there,`,
        ``,
        `Great news! Your submission for "${toolName}" has been reviewed and approved by our team.`,
        ``,
        `It is now live in draft form and will be published to the AI Tools Directory shortly.`,
        ``,
        `Thank you for contributing to our directory,`,
        `The AI Tools Directory Team`,
      ].join("\n"),
      html: `
        <p>Hi there,</p>
        <p>Great news! Your submission for <strong>${toolName}</strong> has been reviewed and approved by our team.</p>
        <p>It is now live in draft form and will be published to the AI Tools Directory shortly.</p>
        <p>Thank you for contributing to our directory,<br>The AI Tools Directory Team</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send submission approved email:", err);
  }
}
