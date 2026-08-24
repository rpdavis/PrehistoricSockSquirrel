const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();
const db = admin.firestore();

const SITE_URL = "https://prehistoric-sock-squirrel.web.app";
const SEND_DELAY_MS = 150;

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
      <h1 style="color: #2c1810; font-size: 1.5rem;">${escapeHtml(siteName)}</h1>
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function wantsDigest(data) {
  return data?.notifyNewPosts !== false;
}

async function requireAdmin(req, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  try {
    const token = authHeader.split("Bearer ")[1];
    return await admin.auth().verifyIdToken(token);
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
    return null;
  }
}

function itemUrl(kind, item) {
  const slug = item.slug || item.id;
  if (kind === "comic") return `${SITE_URL}/comics/${encodeURIComponent(slug)}`;
  if (kind === "video") return `${SITE_URL}/videos/${encodeURIComponent(slug)}`;
  return `${SITE_URL}/blog/${encodeURIComponent(slug)}`;
}

const DIGEST_COPY_DEFAULTS = {
  subjectOne: "New this week: {title}",
  subjectMany: "This week from {siteName}",
  intro: "Here's what went up this week:",
  extraMessage: "",
  clearExtraAfterSend: false
};

function digestCopyFrom(data) {
  const d = data || {};
  return {
    subjectOne: String(d.subjectOne || "").trim() || DIGEST_COPY_DEFAULTS.subjectOne,
    subjectMany: String(d.subjectMany || "").trim() || DIGEST_COPY_DEFAULTS.subjectMany,
    intro: String(d.intro || "").trim() || DIGEST_COPY_DEFAULTS.intro,
    extraMessage: String(d.extraMessage || "").trim(),
    clearExtraAfterSend: d.clearExtraAfterSend === true
  };
}

function fillDigestTemplate(str, vars) {
  return String(str || "")
    .replace(/\{title\}/g, vars.title || "")
    .replace(/\{siteName\}/g, vars.siteName || "")
    .replace(/\s+/g, " ")
    .trim();
}

function digestSubject(siteName, items, copy) {
  const vars = { title: items[0]?.title || "new post", siteName };
  if (items.length === 1) return fillDigestTemplate(copy.subjectOne, vars);
  return fillDigestTemplate(copy.subjectMany, vars);
}

function digestBodyHtml(items, copy) {
  const groups = [
    { kind: "comic", heading: "Comics" },
    { kind: "post", heading: "Blog" },
    { kind: "video", heading: "Videos" }
  ];

  const sections = groups.map(({ kind, heading }) => {
    const list = items.filter((item) => item.kind === kind);
    if (!list.length) return "";
    const rows = list.map((item) => {
      const url = itemUrl(kind, item);
      return `<li style="margin: 0.4rem 0;"><a href="${url}" style="color: #8b4513; font-weight: 700;">${escapeHtml(item.title)}</a></li>`;
    }).join("");
    return `
      <h2 style="color: #2c1810; font-size: 1.1rem; margin: 1.25rem 0 0.4rem;">${heading}</h2>
      <ul style="padding-left: 1.2rem; margin: 0;">${rows}</ul>
    `;
  }).join("");

  const extra = copy.extraMessage
    ? `<p style="white-space: pre-wrap;">${escapeHtml(copy.extraMessage)}</p>`
    : "";

  return `
    <div style="color: #2c1810; font-size: 1rem; line-height: 1.6;">
      <p>${escapeHtml(copy.intro)}</p>
      ${extra}
      ${sections}
    </div>
  `;
}

function itemWentLiveAt(data) {
  // "When" on comics/posts is stored as scheduledFor. Post now uses publishedAt/createdAt.
  return toDate(data.scheduledFor) || toDate(data.publishedAt) || toDate(data.createdAt);
}

async function collectNewItems(since, now) {
  const items = [];

  const [comicsSnap, videosSnap, postsSnap] = await Promise.all([
    db.collection("comics").get(),
    db.collection("videos").get(),
    db.collection("posts").where("status", "==", "published").get()
  ]);

  function consider(doc, kind, fallbackTitle) {
    const data = doc.data();
    if (data.deletedAt) return;
    const liveAt = itemWentLiveAt(data);
    // Only include content that is already public. A scheduled "When" in the
    // future is skipped until that time has actually passed.
    if (!liveAt || liveAt <= since || liveAt > now) return;
    items.push({
      kind,
      id: doc.id,
      title: data.title || fallbackTitle,
      slug: data.slug,
      at: liveAt
    });
  }

  comicsSnap.forEach((doc) => consider(doc, "comic", "Untitled comic"));
  videosSnap.forEach((doc) => consider(doc, "video", "Untitled video"));
  postsSnap.forEach((doc) => consider(doc, "post", "Untitled post"));

  items.sort((a, b) => a.at - b.at);
  return items;
}

async function runDigest() {
  const config = await getEmailConfig();
  const transporter = await createTransporter(config);
  if (!transporter) {
    return { sent: 0, failed: 0, skipped: true, reason: "Email not configured" };
  }

  const stateRef = db.doc("siteSettings/digest");
  const stateSnap = await stateRef.get();
  const lastRunAt = toDate(stateSnap.data()?.lastRunAt);
  const now = new Date();
  const since = lastRunAt || new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const items = await collectNewItems(since, now);
  if (!items.length) {
    await stateRef.set({ lastRunAt: admin.firestore.Timestamp.fromDate(now) }, { merge: true });
    return { sent: 0, failed: 0, skipped: true, itemCount: 0, reason: "No new content" };
  }

  const subscribersSnap = await db.collection("subscribers").get();
  const recipients = subscribersSnap.docs.filter((doc) => {
    const data = doc.data();
    return data.email && wantsDigest(data);
  });

  if (!recipients.length) {
    await stateRef.set({ lastRunAt: admin.firestore.Timestamp.fromDate(now) }, { merge: true });
    return { sent: 0, failed: 0, skipped: true, itemCount: items.length, reason: "No subscribers opted in" };
  }

  const siteName = await getSiteName();
  const copy = digestCopyFrom(stateSnap.data());
  const subject = digestSubject(siteName, items, copy);
  const bodyHtml = digestBodyHtml(items, copy);

  let sent = 0;
  let failed = 0;

  for (const doc of recipients) {
    const email = doc.data().email;
    const unsubscribeUrl = `${SITE_URL}/unsubscribe?id=${doc.id}`;
    try {
      await transporter.sendMail({
        from: `"${siteName}" <${config.senderEmail}>`,
        to: email,
        subject,
        html: emailWrapper(siteName, bodyHtml, unsubscribeUrl)
      });
      sent++;
    } catch (err) {
      console.error(`Digest failed for ${email}:`, err.message);
      failed++;
    }
    await delay(SEND_DELAY_MS);
  }

  const digestUpdate = {
    lastRunAt: admin.firestore.Timestamp.fromDate(now),
    lastSentAt: admin.firestore.Timestamp.fromDate(now),
    lastItemCount: items.length,
    lastSent: sent,
    lastFailed: failed
  };
  if (copy.clearExtraAfterSend && sent > 0) {
    digestUpdate.extraMessage = "";
  }

  await stateRef.set(digestUpdate, { merge: true });

  console.log(`Weekly digest: ${items.length} items, sent ${sent}, failed ${failed}`);
  return { sent, failed, skipped: false, itemCount: items.length, total: recipients.length };
}

// Welcome email on new subscriber
exports.onSubscriberCreated = onDocumentCreated("subscribers/{subscriberId}", async (event) => {
  const snap = event.data;
  if (!snap) return;

  const data = snap.data();
  const { email } = data;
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
    const digestNote = wantsDigest(data)
      ? "You'll get one email a week when new comics, posts, or videos go up."
      : "We'll send occasional updates from the site.";

    const bodyHtml = `
      <div style="color: #2c1810; font-size: 1rem; line-height: 1.6;">
        <p>Thanks for subscribing! ${digestNote}</p>
        <p>Stay tuned for updates from <strong>${escapeHtml(siteName)}</strong>.</p>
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

  const decoded = await requireAdmin(req, res);
  if (!decoded) return;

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
      await delay(SEND_DELAY_MS);
    }

    return res.json({ sent, failed, total: subscribersSnap.size });
  } catch (err) {
    console.error("Newsletter error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Weekly digest: Monday 8am Pacific. Uses each item's When/go-live time, not save time.
exports.sendDailyDigest = onSchedule({
  schedule: "0 8 * * 1",
  timeZone: "America/Los_Angeles",
  timeoutSeconds: 540,
  memory: "256MiB"
}, async () => {
  const result = await runDigest();
  console.log("Scheduled digest result:", result);
});

// Admin-triggered digest (same content window as the Monday send).
exports.sendDailyDigestNow = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const decoded = await requireAdmin(req, res);
  if (!decoded) return;

  try {
    const result = await runDigest();
    if (result.reason === "Email not configured") {
      return res.status(500).json({
        error: "Email not configured. Go to Admin > Email Settings and add your Gmail address and App Password."
      });
    }
    return res.json(result);
  } catch (err) {
    console.error("Digest now error:", err);
    return res.status(500).json({ error: err.message });
  }
});
