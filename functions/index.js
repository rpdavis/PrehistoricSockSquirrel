const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();
const db = admin.firestore();

const SITE_URL = "https://prehistoric-sock-squirrel.web.app";

async function getEmailConfig() {
  const configSnap = await db.doc("siteSettings/email").get();
  return configSnap.exists ? configSnap.data() : {};
}

async function getSiteName() {
  const siteSnap = await db.doc("siteSettings/site").get();
  return siteSnap.exists ? siteSnap.data().siteName || "Prehistoric Sock Squirrel" : "Prehistoric Sock Squirrel";
}

async function createTransporter(config) {
  if (!config.senderEmail || !config.senderAppPassword) {
    return null;
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: config.senderEmail, pass: config.senderAppPassword }
  });
}

function emailWrapper(siteName, bodyHtml, unsubscribeUrl) {
  return `
    <div style="font-family: 'Comic Sans MS', cursive, sans-serif; max-width: 600px; margin: 0 auto; background: #fff8ee; border: 3px solid #d4a574; border-radius: 8px; padding: 2rem;">
      <h1 style="color: #2c1810; font-size: 1.5rem;">${siteName}</h1>
      ${bodyHtml}
      <hr style="border: none; border-top: 2px dashed #d4a574; margin: 1.5rem 0;" />
      <p style="color: #8b4513; font-size: 0.85rem;">
        Visit us at <a href="${SITE_URL}" style="color: #8b4513;">${SITE_URL.replace("https://", "")}</a>
      </p>
      <p style="color: #999; font-size: 0.75rem; margin-top: 0.5rem;">
        <a href="${unsubscribeUrl}" style="color: #999;">Unsubscribe</a>
      </p>
    </div>
  `;
}

// Welcome email on new subscriber
exports.onSubscriberCreated = onDocumentCreated("subscribers/{subscriberId}", async (event) => {
  const snap = event.data;
  if (!snap) return;

  const { email } = snap.data();
  if (!email) return;

  try {
    const config = await getEmailConfig();
    const transporter = await createTransporter(config);
    if (!transporter) {
      console.log("Email not configured, skipping welcome email");
      return;
    }

    const siteName = await getSiteName();
    const subscriberId = event.params.subscriberId;
    const unsubscribeUrl = `${SITE_URL}/unsubscribe?id=${subscriberId}`;

    const bodyHtml = `
      <div style="color: #2c1810; font-size: 1rem; line-height: 1.6;">
        <p>Thanks for subscribing! You'll be the first to know when new comics drop.</p>
        <p>Stay tuned for updates from <strong>${siteName}</strong>.</p>
      </div>
    `;

    await transporter.sendMail({
      from: `"${siteName}" <${config.senderEmail}>`,
      to: email,
      subject: `Welcome to ${siteName}!`,
      html: emailWrapper(siteName, bodyHtml, unsubscribeUrl)
    });

    console.log(`Welcome email sent to ${email}`);
  } catch (err) {
    console.error(`Failed to send welcome email to ${email}:`, err.message);
  }
});

// Unsubscribe endpoint
exports.unsubscribe = onRequest({ cors: true }, async (req, res) => {
  const id = req.query.id || req.body?.id;
  if (!id) {
    return res.status(400).json({ error: "Missing subscriber ID" });
  }

  try {
    const docRef = db.collection("subscribers").doc(id);
    const snap = await docRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: "Subscriber not found" });
    }

    await docRef.delete();
    return res.json({ success: true });
  } catch (err) {
    console.error("Unsubscribe error:", err);
    return res.status(500).json({ error: "Failed to unsubscribe" });
  }
});

// Send newsletter to all subscribers
exports.sendNewsletter = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const token = authHeader.split("Bearer ")[1];
    await admin.auth().verifyIdToken(token);
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }

  const { subject, message } = req.body;
  if (!subject || !message) {
    return res.status(400).json({ error: "Subject and message are required" });
  }

  try {
    const config = await getEmailConfig();
    const transporter = await createTransporter(config);

    if (!transporter) {
      return res.status(500).json({
        error: "Email not configured. Go to Admin > Email Settings and add your Gmail address and App Password."
      });
    }

    const subscribersSnap = await db.collection("subscribers").get();
    if (subscribersSnap.empty) {
      return res.json({ sent: 0, message: "No subscribers found" });
    }

    const siteName = await getSiteName();

    let sent = 0;
    let failed = 0;

    for (const doc of subscribersSnap.docs) {
      const email = doc.data().email;
      if (!email) continue;

      const unsubscribeUrl = `${SITE_URL}/unsubscribe?id=${doc.id}`;
      const bodyHtml = `<div style="color: #2c1810; font-size: 1rem; line-height: 1.6; white-space: pre-wrap;">${message}</div>`;

      try {
        await transporter.sendMail({
          from: `"${siteName}" <${config.senderEmail}>`,
          to: email,
          subject: subject,
          html: emailWrapper(siteName, bodyHtml, unsubscribeUrl)
        });
        sent++;
      } catch (err) {
        console.error(`Failed to send to ${email}:`, err.message);
        failed++;
      }
    }

    return res.json({ sent, failed, total: subscribersSnap.size });
  } catch (err) {
    console.error("Newsletter error:", err);
    return res.status(500).json({ error: err.message });
  }
});
