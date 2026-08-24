<template>
  <div class="admin-page">
    <h1 class="page-title">Admin</h1>

    <div v-if="!user" class="auth-section">
      <h2>Sign in to upload comics</h2>
      <button class="google-btn" @click="signInWithGoogle" :disabled="authLoading">
        <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {{ authLoading ? 'Signing in...' : 'Sign in with Google' }}
      </button>
      <p v-if="authError" class="error">{{ authError }}</p>
    </div>

    <div v-else-if="checkingAdmin" class="auth-section">
      <p>Checking access...</p>
    </div>

    <div v-else-if="!isAdmin" class="auth-section">
      <h2>Access Denied</h2>
      <p>{{ user.email }} is not an authorized admin.</p>
      <button class="logout-btn" @click="logout">Sign out</button>
    </div>

    <div v-else class="admin-layout">
      <aside class="admin-sidebar">
        <div class="sidebar-brand">
          <span class="sidebar-brand-text">{{ siteForm.siteName || 'Admin' }}</span>
          <span class="sidebar-brand-sub">Control panel</span>
        </div>
        <nav class="sidebar-nav">
          <button class="sidebar-link" :class="{ active: activeSection === 'dashboard' }" @click="selectSection('dashboard')">Dashboard</button>

          <span class="sidebar-group-label">Content</span>
          <button class="sidebar-link" :class="{ active: activeSection === 'comics' }" @click="selectSection('comics')">Comics</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'videos' }" @click="selectSection('videos')">Videos</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'blog' }" @click="selectSection('blog')">Blog Posts</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'shop' }" @click="selectSection('shop')">Shop</button>

          <span class="sidebar-group-label">Audience</span>
          <button class="sidebar-link" :class="{ active: activeSection === 'subscribers' }" @click="selectSection('subscribers')">Subscribers<span v-if="subscriberCount" class="btn-badge">{{ subscriberCount }}</span></button>
          <button class="sidebar-link" :class="{ active: activeSection === 'digest' }" @click="selectSection('digest')">New post update</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'comments' }" @click="selectSection('comments')">Comments</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'newsletter' }" @click="selectSection('newsletter')">Send Newsletter</button>

          <span class="sidebar-group-label">Appearance</span>
          <button class="sidebar-link" :class="{ active: activeSection === 'theme' }" @click="selectSection('theme')">Theme</button>

          <span class="sidebar-group-label">Settings</span>
          <button class="sidebar-link" :class="{ active: activeSection === 'siteText' }" @click="selectSection('siteText')">Site Text</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'email' }" @click="selectSection('email')">Email Settings</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'admins' }" @click="selectSection('admins')">Manage Admins</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'trash' }" @click="selectSection('trash')">Trash</button>
        </nav>
        <div class="sidebar-footer">
          <span class="sidebar-user">{{ user.email }}</span>
          <button class="logout-btn" @click="logout">Sign out</button>
        </div>
      </aside>

      <div class="admin-content">
        <!-- Dashboard panel -->
        <section v-if="activeSection === 'dashboard'" class="admin-panel">
          <div class="panel-header"><h2>Dashboard</h2></div>
          <div class="dash-cards">
            <button class="dash-card" @click="selectSection('comics')">
              <span class="dash-card-num">{{ adminComics.length }}</span>
              <span class="dash-card-label">Comics</span>
            </button>
            <button class="dash-card" @click="selectSection('subscribers')">
              <span class="dash-card-num">{{ subscriberCount }}</span>
              <span class="dash-card-label">Subscribers</span>
            </button>
            <button class="dash-card" @click="selectSection('videos')">
              <span class="dash-card-label">Manage Videos &rarr;</span>
            </button>
            <button class="dash-card" @click="selectSection('blog')">
              <span class="dash-card-label">Manage Blog &rarr;</span>
            </button>
            <button class="dash-card" @click="selectSection('shop')">
              <span class="dash-card-label">Manage Shop &rarr;</span>
            </button>
          </div>
        </section>

      <!-- Theme panel -->
      <section v-if="activeSection === 'theme'" class="admin-panel">
          <div class="panel-header">
            <h2>Theme</h2>
            <div class="panel-actions">
              <button type="button" class="action-btn cancel-btn" @click="resetThemeForm">Revert</button>
              <button type="button" class="action-btn save-btn" :disabled="savingTheme" @click="saveThemeSettings">{{ savingTheme ? 'Saving...' : 'Save Theme' }}</button>
            </div>
          </div>
          <p class="hint">Changes preview live across the site as you edit. Nothing is permanent until you press <strong>Save Theme</strong>.</p>

          <div class="theme-section">
            <span class="theme-section-label">Presets</span>
            <div class="theme-presets">
              <button
                v-for="preset in themePresets"
                :key="preset.name"
                type="button"
                class="theme-preset"
                @click="applyPreset(preset)"
              >
                <span class="theme-preset-swatches">
                  <span :style="{ background: preset.bg }"></span>
                  <span :style="{ background: preset.paper }"></span>
                  <span :style="{ background: preset.accent }"></span>
                  <span :style="{ background: preset.border }"></span>
                </span>
                {{ preset.name }}
              </button>
              <button
                v-for="preset in customPresets"
                :key="'custom-' + preset.name"
                type="button"
                class="theme-preset theme-preset--custom"
                @click="applyPreset(preset)"
              >
                <span class="theme-preset-swatches">
                  <span :style="{ background: preset.bg }"></span>
                  <span :style="{ background: preset.paper }"></span>
                  <span :style="{ background: preset.accent }"></span>
                  <span :style="{ background: preset.border }"></span>
                </span>
                {{ preset.name }}
                <span class="theme-preset-del" title="Delete preset" @click.stop="removeCustomPreset(preset.name)">&times;</span>
              </button>
            </div>
            <div class="theme-save-preset">
              <input v-model="newPresetName" type="text" placeholder="New preset name" />
              <button type="button" class="action-btn save-btn" @click="saveCurrentAsPreset">Save current as preset</button>
            </div>
          </div>

          <div class="theme-section">
            <span class="theme-section-label">Colors</span>
            <div class="theme-colors">
              <label class="theme-color"><span>Background</span><input v-model="themeForm.bg" type="color" /></label>
              <label class="theme-color"><span>Card / paper</span><input v-model="themeForm.paper" type="color" /></label>
              <label class="theme-color"><span>Text (ink)</span><input v-model="themeForm.ink" type="color" /></label>
              <label class="theme-color"><span>Accent</span><input v-model="themeForm.accent" type="color" /></label>
              <label class="theme-color"><span>Accent (light)</span><input v-model="themeForm.accentLight" type="color" /></label>
              <label class="theme-color"><span>Border</span><input v-model="themeForm.border" type="color" /></label>
            </div>
          </div>

          <div class="theme-section">
            <span class="theme-section-label">Fonts</span>
            <div class="theme-fonts">
              <label class="theme-font">
                <span>Headings</span>
                <select v-model="themeForm.fontDisplay">
                  <option v-for="f in fontOptions.display" :key="f.value" :value="f.value">{{ f.label }}</option>
                </select>
              </label>
              <label class="theme-font">
                <span>Body text</span>
                <select v-model="themeForm.fontBody">
                  <option v-for="f in fontOptions.body" :key="f.value" :value="f.value">{{ f.label }}</option>
                </select>
              </label>
            </div>
          </div>

          <div class="theme-section">
            <span class="theme-section-label">Text size</span>
            <div class="theme-size">
              <input v-model.number="themeForm.fontScale" type="range" min="80" max="160" step="5" />
              <span class="theme-size-val">{{ themeForm.fontScale }}%</span>
              <button type="button" class="action-btn" @click="themeForm.fontScale = 100">Reset</button>
            </div>
            <p class="hint" style="margin: 0.4rem 0 0;">Scales all text on the site up or down. 100% is the default.</p>
          </div>

          <div class="theme-section">
            <span class="theme-section-label">Preview</span>
            <div class="theme-preview">
              <h3 class="theme-preview-title">The quick brown squirrel</h3>
              <p class="theme-preview-body">Body text in your chosen font, on the card background.</p>
              <div class="theme-preview-btns">
                <button type="button" class="theme-preview-accent">Accent button</button>
                <span class="theme-preview-chip">Bordered chip</span>
              </div>
            </div>
          </div>

          <p v-if="themeSuccess" class="success">{{ themeSuccess }}</p>
      </section>

      <!-- Site Text & Home Layout panel -->
      <section v-if="activeSection === 'siteText'" class="admin-panel">
          <div class="panel-header">
            <h2>Site Text &amp; Home Layout</h2>
          </div>
          <form class="dialog-form" @submit.prevent="saveSiteText">
            <span class="theme-section-label">Text</span>
            <label>Site name (header & footer) <input v-model="siteForm.siteName" type="text" /></label>
            <label>Hero title <input v-model="siteForm.heroTitle" type="text" /></label>
            <label>Hero subtitle <textarea v-model="siteForm.heroSubtitle" rows="2"></textarea></label>

            <span class="theme-section-label">Hero image</span>
            <label>
              Image placement
              <select v-model="siteForm.heroImagePlacement">
                <option value="none">No image</option>
                <option value="full">Full header (hide title &amp; subtitle on home page)</option>
                <option value="left">Left of subtitle</option>
                <option value="right">Right of subtitle</option>
              </select>
            </label>
            <p v-if="siteForm.heroImagePlacement === 'full'" class="hint">
              On the home page, only the image shows in the hero — title and subtitle are hidden until you change placement.
            </p>
            <div v-if="siteForm.heroImagePlacement !== 'none'" class="hero-image-admin">
              <div class="upload-row">
                <label>
                  Hero image
                  <input type="file" accept="image/*" @change="onHeroImageChange" />
                </label>
                <DrivePickerBtn label="Image from Drive" @picked="onDriveHeroImage" />
              </div>
              <div v-if="heroImagePreview" class="hero-image-preview-row">
                <img :src="heroImagePreview" alt="Hero preview" class="hero-image-preview-thumb" />
                <button type="button" class="action-btn delete-btn" @click="removeHeroImage">Remove image</button>
              </div>
            </div>

            <label>Empty comics message <input v-model="siteForm.emptyComicsMessage" type="text" /></label>
            <label>Subscribe intro <textarea v-model="siteForm.subscribeIntro" rows="2"></textarea></label>
            <label>Subscribe success message <input v-model="siteForm.subscribeSuccessMessage" type="text" /></label>
            <label>Footer text (use {year} for current year) <input v-model="siteForm.footerText" type="text" /></label>
            <label>Contact email (shown to blocked commenters) <input v-model="siteForm.contactEmail" type="email" placeholder="you@example.com" /></label>

            <HomeLayoutEditor v-model="homeSections" />

            <button type="submit" :disabled="savingSiteText || heroImageUploading">{{ savingSiteText ? 'Saving...' : 'Save Changes' }}</button>
            <p v-if="heroImageUploading" class="hint">Uploading hero image…</p>
            <p v-if="siteTextSuccess" class="success">{{ siteTextSuccess }}</p>
            <p v-if="siteTextError" class="error">{{ siteTextError }}</p>
          </form>
      </section>

      <!-- Upload Comic Dialog -->
      <div v-if="showUpload" class="dialog-overlay" @click.self="showUpload = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Upload New Comic</h2>
            <button class="dialog-close" @click="showUpload = false">&times;</button>
          </div>
          <form class="dialog-form" @submit.prevent="uploadComic">
            <label>
              Title
              <input v-model="form.title" type="text" required placeholder="Comic title" />
            </label>
            <label>
              Description
              <textarea v-model="form.description" placeholder="Brief description (optional)" rows="3"></textarea>
            </label>
            <div class="upload-row">
              <label>
                Cover image (first image)
                <input type="file" accept="image/*" @change="onCoverChange" />
              </label>
              <DrivePickerBtn label="Cover from Drive" @picked="onDriveCover" />
            </div>
            <div v-if="form.coverFile" class="pending-page-row">
              <img :src="fileThumbUrl(form.coverFile)" class="pending-page-thumb" alt="Cover preview" />
              <span class="pending-page-label">Cover · {{ form.coverFile.name }}</span>
              <button type="button" class="action-btn" @click="cropPendingCover">Crop</button>
              <button type="button" class="action-btn delete-btn" @click="form.coverFile = null">Remove</button>
            </div>
            <div class="upload-row">
              <label>
                Comic pages (images in order)
                <input type="file" accept="image/*" multiple @change="onPagesChange" />
              </label>
              <DrivePickerBtn label="Pages from Drive" multiple @picked="onDrivePages" />
            </div>
            <div class="upload-row">
              <label class="pdf-upload-label">
                Or add pages from a PDF (each page becomes a comic page)
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  :disabled="pdfConvert.running"
                  @change="onPagesPdfChange"
                />
              </label>
              <span v-if="pdfConvert.running && pdfConvert.target === 'new'" class="pdf-progress">
                Converting PDF… {{ pdfConvert.done }}/{{ pdfConvert.total || '?' }}
              </span>
            </div>
            <div v-if="form.pageFiles.length" class="page-texts-section">
              <span class="page-texts-label">Pages ({{ form.pageFiles.length }}):</span>
              <div
                v-for="(file, i) in form.pageFiles"
                :key="i"
                class="pending-page-row"
              >
                <img :src="fileThumbUrl(file)" class="pending-page-thumb" :alt="`Page ${i + 1} preview`" />
                <span class="pending-page-label">Page {{ i + 1 }} · {{ file.name }}</span>
                <input
                  v-model="form.pageTexts[i]"
                  type="text"
                  :placeholder="`Caption for page ${i + 1} (optional)`"
                  class="page-text-input"
                />
                <button type="button" class="action-btn" :disabled="i === 0" :title="`Move page ${i + 1} up`" @click="movePendingPage(i, -1)">↑</button>
                <button type="button" class="action-btn" :disabled="i === form.pageFiles.length - 1" :title="`Move page ${i + 1} down`" @click="movePendingPage(i, 1)">↓</button>
                <button type="button" class="action-btn" :title="`Crop page ${i + 1}`" @click="cropPendingPage(i)">Crop</button>
                <button type="button" class="action-btn" :title="`Split page ${i + 1} into multiple pages`" @click="splitPendingPage(i)">Split</button>
                <button type="button" class="action-btn delete-btn" :title="`Remove page ${i + 1}`" @click="removePendingPage(i)">×</button>
              </div>
            </div>
            <div class="publish-when">
              <span class="publish-when-heading">When</span>
              <label class="publish-when-option">
                <input v-model="form.publishWhen" type="radio" name="upload-publish-when" value="now" />
                Post now
              </label>
              <label class="publish-when-option">
                <input v-model="form.publishWhen" type="radio" name="upload-publish-when" value="later" />
                Schedule for later
              </label>
              <label v-if="form.publishWhen === 'later'">
                Date and time
                <input v-model="form.scheduledFor" type="datetime-local" required :min="minDatetimeLocal" />
              </label>
            </div>
            <button type="submit" :disabled="uploading">
              {{ uploading ? 'Uploading...' : (form.publishWhen === 'later' ? 'Schedule Comic' : 'Upload Comic') }}
            </button>
            <p v-if="uploadError" class="error">{{ uploadError }}</p>
            <p v-if="uploadSuccess" class="success">{{ uploadSuccess }}</p>
          </form>
        </div>
      </div>

      <!-- Email Settings panel -->
      <section v-if="activeSection === 'email'" class="admin-panel">
          <div class="panel-header">
            <h2>Email Settings</h2>
          </div>
          <p class="hint">Configure Gmail to send newsletters and the weekly new-post digest. Use a <a href="https://myaccount.google.com/apppasswords" target="_blank">Google App Password</a>, not your regular password. Opted-in subscribers get one digest Monday at 8am Pacific if something new went live that week.</p>
          <form class="dialog-form" @submit.prevent="saveEmailConfig">
            <label>Gmail address <input v-model="emailConfig.senderEmail" type="email" placeholder="you@gmail.com" /></label>
            <label>App password <input v-model="emailConfig.senderAppPassword" type="password" placeholder="xxxx xxxx xxxx xxxx" /></label>
            <button type="submit" :disabled="savingEmailConfig">{{ savingEmailConfig ? 'Saving...' : 'Save Email Settings' }}</button>
            <p v-if="emailConfigSuccess" class="success">{{ emailConfigSuccess }}</p>
          </form>
      </section>

      <!-- Send Newsletter panel -->
      <section v-if="activeSection === 'newsletter'" class="admin-panel">
          <div class="panel-header">
            <h2>Send Newsletter</h2>
          </div>
          <p class="hint">This is a one-off message to every subscriber. The weekly recap of new comics, posts, and videos is edited under <button type="button" class="text-link" @click="selectSection('digest')">New post update</button>.</p>
          <form class="dialog-form" @submit.prevent="sendNewsletter">
            <label>Subject <input v-model="newsletter.subject" type="text" required placeholder="New comic is here!" /></label>
            <label>Message <textarea v-model="newsletter.message" rows="6" required placeholder="Write your message to subscribers..."></textarea></label>
            <button type="submit" class="send-newsletter-btn" :disabled="sendingNewsletter">{{ sendingNewsletter ? 'Sending...' : 'Send to All Subscribers' }}</button>
            <p v-if="newsletterResult" :class="newsletterResult.startsWith('Error') ? 'error' : 'success'">{{ newsletterResult }}</p>
          </form>
      </section>

      <!-- New post update (weekly digest copy) -->
      <section v-if="activeSection === 'digest'" class="admin-panel">
          <div class="panel-header">
            <h2>New post update</h2>
          </div>
          <p class="hint">
            Opted-in subscribers get this email Monday at 8am Pacific, and only if at least one comic, post, or video went live that week. Quiet weeks send nothing. The list of new titles is filled in automatically — you write the wording around it.
          </p>

          <div class="digest-preview">
            <h3>What they see</h3>
            <p class="digest-preview-subject"><span>Subject (one new thing)</span> {{ digestPreview.subjectOne }}</p>
            <p class="digest-preview-subject"><span>Subject (several new things)</span> {{ digestPreview.subjectMany }}</p>
            <div class="digest-preview-card">
              <p class="digest-preview-sitename">{{ digestPreview.siteName }}</p>
              <p>{{ digestPreview.intro }}</p>
              <p v-if="digestPreview.extra" class="digest-preview-extra">{{ digestPreview.extra }}</p>
              <p class="digest-preview-heading">Comics</p>
              <p class="digest-preview-item">Example Comic Title</p>
              <p class="digest-preview-heading">Blog</p>
              <p class="digest-preview-item">Example Post Title</p>
              <p class="digest-preview-foot">Visit us at prehistoric-sock-squirrel.web.app · Unsubscribe</p>
            </div>
          </div>

          <form class="dialog-form" @submit.prevent="saveDigestCopy">
            <label>
              Subject when there is one new thing
              <input v-model="digestForm.subjectOne" type="text" maxlength="160" placeholder="New this week: {title}" />
              <span class="label-hint">Use {title} for the comic/post/video name, {siteName} for the site name.</span>
            </label>
            <label>
              Subject when there are several new things
              <input v-model="digestForm.subjectMany" type="text" maxlength="160" placeholder="This week from {siteName}" />
              <span class="label-hint">Use {siteName} for the site name.</span>
            </label>
            <label>
              Intro line
              <input v-model="digestForm.intro" type="text" maxlength="200" placeholder="Here's what went up this week:" />
            </label>
            <label>
              Extra message (optional)
              <textarea v-model="digestForm.extraMessage" rows="4" maxlength="2000" placeholder="A note from you — sale, thanks, whatever you want to add this week."></textarea>
              <span class="label-hint">Shows under the intro, above the list of new titles. Leave blank to skip.</span>
            </label>
            <label class="digest-once-check">
              <input v-model="digestForm.clearExtraAfterSend" type="checkbox" />
              <span>Clear the extra message after the next digest is sent (so it is only used once)</span>
            </label>
            <button type="submit" :disabled="savingDigestCopy">{{ savingDigestCopy ? 'Saving...' : 'Save email wording' }}</button>
            <p v-if="digestCopySuccess" class="success">{{ digestCopySuccess }}</p>
            <p v-if="digestCopyError" class="error">{{ digestCopyError }}</p>
          </form>

          <div class="digest-box">
            <h3>Send now</h3>
            <p>Send the recap now for anything that went live since the last send. Harmless if nothing new is up.</p>
            <button type="button" class="action-btn" :disabled="sendingDigest" @click="sendDigestNow">
              {{ sendingDigest ? 'Sending digest...' : 'Send digest now' }}
            </button>
            <p v-if="digestResult" :class="digestResult.startsWith('Error') ? 'error' : 'success'">{{ digestResult }}</p>
          </div>
      </section>

      <!-- Manage Admins panel -->
      <section v-if="activeSection === 'admins'" class="admin-panel">
          <div class="panel-header">
            <h2>Manage Admins</h2>
          </div>
          <p class="hint">Only these email addresses can access the admin panel and upload comics.</p>
          <ul class="admin-list">
            <li v-for="a in adminEmails" :key="a" class="admin-row">
              <span>{{ a }}</span>
              <button v-if="adminEmails.length > 1" class="action-btn delete-btn" @click="removeAdmin(a)">Remove</button>
            </li>
          </ul>
          <form class="add-admin-form" @submit.prevent="addAdmin">
            <input v-model="newAdminEmail" type="email" placeholder="email@example.com" required />
            <button type="submit">Add Admin</button>
          </form>
      </section>

      <!-- Subscribers panel -->
      <section v-if="activeSection === 'subscribers'" class="admin-panel">
          <div class="panel-header">
            <h2>Subscribers ({{ subscribers.length }})</h2>
          </div>
          <p class="hint">“Digest” means they’ll get one email a week when you post new comics, videos, or blog posts. Existing subscribers are included unless they opted out.</p>
          <div v-if="subscribersLoading" class="loading">Loading...</div>
          <div v-else-if="subscribers.length === 0">
            <p style="color: var(--color-accent);">No subscribers yet.</p>
          </div>
          <ul v-else class="admin-list">
            <li v-for="s in subscribers" :key="s.id" class="admin-row">
              <div style="flex: 1; min-width: 0;">
                <span v-if="s.name" style="font-weight: 700;">{{ s.name }}</span>
                <span :style="s.name ? 'color: var(--color-accent); margin-left: 0.5rem;' : 'font-weight: 700;'">{{ s.email }}</span>
                <span
                  class="comment-status-badge"
                  :class="s.verified ? 'badge-visible' : 'badge-hidden'"
                >{{ s.verified ? 'Verified' : 'Unverified' }}</span>
                <span
                  class="comment-status-badge"
                  :class="s.notifyNewPosts !== false ? 'badge-visible' : 'badge-hidden'"
                >{{ s.notifyNewPosts !== false ? 'Digest' : 'No digest' }}</span>
                <span v-if="s.createdAt" style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">
                  {{ formatDate(s.createdAt) }}
                </span>
              </div>
              <button class="action-btn delete-btn" @click="removeSubscriber(s)">Remove</button>
            </li>
          </ul>
      </section>

      <!-- Comments moderation panel -->
      <section v-if="activeSection === 'comments'" class="admin-panel">
          <div class="panel-header">
            <h2>Comments</h2>
            <button class="action-btn" :disabled="commentsLoading" @click="openComments">Refresh</button>
          </div>

          <div class="block-manager">
            <h3 style="margin: 0 0 0.5rem;">Blocked from commenting</h3>
            <div class="block-input-row">
              <input
                v-model="blockInput"
                type="text"
                placeholder="email@example.com or a domain like spammer.com"
                @keyup.enter="blockValue(blockInput)"
              />
              <button class="action-btn delete-btn" @click="blockValue(blockInput)">Block</button>
            </div>
            <p style="color: var(--color-accent); font-size: 0.8rem; margin: 0.3rem 0 0.8rem;">
              Enter a full email to block one person, or a bare domain (e.g. <code>spammer.com</code>) to block everyone with that address.
            </p>
            <div v-if="blockedUsers.length === 0 && standaloneBlockedEmails.length === 0 && blockedDomains.length === 0" style="color: var(--color-accent); font-size: 0.85rem;">
              Nobody is blocked.
            </div>
            <ul v-else class="admin-list">
              <li v-for="b in blockedUsers" :key="'u-' + b.id" class="admin-row">
                <span style="flex: 1; min-width: 0;">
                  <strong>{{ b.name || 'Unknown' }}</strong>
                  <span v-if="b.email" style="color: var(--color-accent); font-size: 0.85rem;"> {{ b.email }}</span>
                  <span class="comment-status-badge badge-hidden">person</span>
                </span>
                <button class="action-btn" @click="unblockPerson(b)">Unblock</button>
              </li>
              <li v-for="b in standaloneBlockedEmails" :key="'e-' + b.id" class="admin-row">
                <span style="flex: 1; min-width: 0;">{{ b.id }} <span class="comment-status-badge badge-hidden">email</span></span>
                <button class="action-btn" @click="unblock('blockedEmails', b.id)">Unblock</button>
              </li>
              <li v-for="b in blockedDomains" :key="'d-' + b.id" class="admin-row">
                <span style="flex: 1; min-width: 0;">{{ b.id }} <span class="comment-status-badge badge-hidden">domain</span></span>
                <button class="action-btn" @click="unblock('blockedDomains', b.id)">Unblock</button>
              </li>
            </ul>
          </div>
          <div v-if="commentsLoading" class="loading">Loading...</div>
          <template v-else>
            <div class="comment-toolbar">
              <div class="comment-filter-tabs">
                <button
                  v-for="f in [{ id: 'all', label: 'All' }, { id: 'visible', label: 'Visible' }, { id: 'hidden', label: `Hidden${hiddenCommentCount ? ' (' + hiddenCommentCount + ')' : ''}` }]"
                  :key="f.id"
                  type="button"
                  class="filter-tab"
                  :class="{ active: commentFilter === f.id }"
                  @click="commentFilter = f.id"
                >{{ f.label }}</button>
              </div>
              <input
                v-model="commentSearch"
                type="search"
                class="comment-search"
                placeholder="Search author, email, or text…"
              />
            </div>

            <p style="color: var(--color-accent); font-size: 0.85rem; margin: 0 0 0.5rem;">
              Showing {{ filteredComments.length }} of {{ modComments.length }} loaded{{ commentsHasMore ? '+' : '' }}
            </p>

            <div v-if="modComments.length === 0">
              <p style="color: var(--color-accent);">No comments yet.</p>
            </div>
            <div v-else-if="filteredComments.length === 0">
              <p style="color: var(--color-accent);">No comments match this filter.</p>
            </div>
            <ul v-else class="admin-list">
              <li v-for="c in filteredComments" :key="c.path" class="admin-row" style="align-items: flex-start; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 0;">
                  <div>
                    <span style="font-weight: 700;">{{ c.authorName || 'Anonymous' }}</span>
                    <span v-if="c.authorEmail" style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">{{ c.authorEmail }}</span>
                    <span
                      class="comment-status-badge"
                      :class="c.status === 'hidden' ? 'badge-hidden' : 'badge-visible'"
                    >{{ c.status === 'hidden' ? 'Hidden' : 'Visible' }}</span>
                  </div>
                  <p style="margin: 0.3rem 0; white-space: pre-wrap; word-break: break-word;">{{ c.text }}</p>
                  <span style="color: var(--color-accent); font-size: 0.8rem;">
                    on {{ c.parentType }}
                    <a v-if="c.parentLink" :href="c.parentLink" target="_blank" rel="noopener">{{ c.parentTitle || c.parentId }}</a>
                    <template v-else>{{ c.parentTitle || c.parentId }}</template>
                    · {{ formatDate(c.createdAt) }}
                  </span>
                </div>
                <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                  <button v-if="c.status !== 'hidden'" class="action-btn" @click="setCommentStatus(c, 'hidden')">Hide</button>
                  <button v-else class="action-btn" @click="setCommentStatus(c, 'visible')">Show</button>
                  <button class="action-btn delete-btn" @click="deleteModComment(c)">Delete</button>
                  <button v-if="c.authorUid || c.authorEmail" class="action-btn delete-btn" @click="blockCommenter(c)">Block</button>
                </div>
              </li>
            </ul>

            <div v-if="commentsHasMore" style="text-align: center; margin-top: 1rem;">
              <button class="action-btn" :disabled="commentsLoadingMore" @click="loadMoreComments">
                {{ commentsLoadingMore ? 'Loading…' : 'Load more' }}
              </button>
            </div>
          </template>
      </section>

      <!-- Shop panel -->
      <section v-if="activeSection === 'shop'" class="admin-panel">
          <div class="panel-header">
            <h2>Manage Shop</h2>
          </div>

          <form class="upload-form" @submit.prevent="saveProduct">
            <h3>{{ editingProductId ? 'Edit Product' : 'Add Product' }}</h3>
            <input v-model="productForm.title" placeholder="Product title" required />
            <textarea v-model="productForm.description" placeholder="Description (optional)" rows="2"></textarea>
            <input v-model="productForm.price" type="number" step="0.01" min="0" placeholder="Price" required />
            <input v-model="productForm.buyUrl" placeholder="Buy URL (Printify link)" required />
            <div class="upload-row">
              <label class="file-label">
                Product image
                <input type="file" accept="image/*" @change="onProductImageChange" />
              </label>
              <DrivePickerBtn label="Image from Drive" @picked="onDriveProductImage" />
            </div>
            <div style="display: flex; gap: 0.5rem;">
              <button type="submit" :disabled="savingProduct">{{ savingProduct ? 'Saving...' : (editingProductId ? 'Update' : 'Add Product') }}</button>
              <button v-if="editingProductId" type="button" @click="cancelProductEdit">Cancel</button>
            </div>
            <p v-if="productSuccess" class="success">{{ productSuccess }}</p>
          </form>

          <div v-if="shopLoading" class="loading">Loading...</div>
          <ul v-else-if="shopProducts.length" class="admin-list" style="margin-top: 1rem;">
            <li v-for="p in shopProducts" :key="p.id" class="admin-row" style="align-items: flex-start;">
              <img v-if="p.thumbnailUrl || p.imageUrl" :src="p.thumbnailUrl || p.imageUrl" :alt="p.title" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; margin-right: 0.75rem;" />
              <div style="flex: 1; min-width: 0;">
                <span style="font-weight: 700;">{{ p.title }}</span>
                <span style="color: var(--color-accent); margin-left: 0.5rem;">${{ Number(p.price).toFixed(2) }}</span>
              </div>
              <button class="action-btn" @click="startProductEdit(p)">Edit</button>
              <button class="action-btn delete-btn" @click="deleteProduct(p)">Delete</button>
            </li>
          </ul>
          <p v-else style="color: var(--color-accent); margin-top: 1rem;">No products yet.</p>
      </section>

      <!-- Trash panel -->
      <section v-if="activeSection === 'trash'" class="admin-panel">
          <div class="panel-header">
            <h2>Trash ({{ trashItems.length }})</h2>
          </div>
          <p class="hint">Deleted items are kept here until you permanently delete them.</p>
          <div v-if="trashLoading" class="loading">Loading...</div>
          <div v-else-if="trashItems.length === 0">
            <p style="color: var(--color-accent);">Trash is empty.</p>
          </div>
          <ul v-else class="admin-list">
            <li v-for="item in trashItems" :key="item.collection + item.id" class="admin-row" style="align-items: flex-start;">
              <div style="flex: 1; min-width: 0;">
                <span class="trash-type-badge">{{ item.type }}</span>
                <span style="font-weight: 700;">{{ item.title }}</span>
                <span style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">{{ trashAge(item) }}</span>
              </div>
              <button class="action-btn save-btn" @click="restoreItem(item)" style="margin-right: 0.5rem;">Restore</button>
              <button class="action-btn delete-btn" @click="permanentlyDelete(item)">Delete Forever</button>
            </li>
          </ul>
      </section>

      <!-- Blog panel -->
      <section v-if="activeSection === 'blog'" class="admin-panel">
          <div class="panel-header">
            <div class="panel-header-row">
              <button v-if="blogEditing && !blogFullscreen" type="button" class="back-to-list-btn" @click="cancelBlogEdit">← Back to posts</button>
              <h2 v-if="!blogFullscreen">{{ blogEditing ? (blogEditingId ? 'Edit Post' : 'New Post') : 'Blog Posts' }}</h2>
              <button
                v-if="blogEditing && !blogFullscreen"
                type="button"
                class="action-btn blog-fs-enter-btn"
                @click="enterBlogFullscreen"
              >Full screen</button>
            </div>
          </div>

          <Teleport to="body" :disabled="!blogFullscreen">
            <div
              v-if="blogEditing"
              class="blog-editor"
              :class="{ 'blog-editor--fullscreen': blogFullscreen }"
            >
              <div v-if="blogFullscreen" class="blog-editor-fs-bar">
                <button type="button" class="back-to-list-btn" @click="cancelBlogEdit">← Back to posts</button>
                <span class="blog-editor-fs-title">{{ blogEditingId ? 'Edit Post' : 'New Post' }}</span>
                <div class="blog-editor-fs-actions">
                  <button type="button" class="action-btn cancel-btn" @click="exitBlogFullscreen">Exit full screen</button>
                  <button type="button" class="action-btn cancel-btn" @click="cancelBlogEdit">Cancel</button>
                  <button type="submit" form="blog-edit-form" class="action-btn save-btn" :disabled="savingBlog">
                    {{ savingBlog ? 'Saving...' : 'Save Post' }}
                  </button>
                </div>
              </div>
              <form id="blog-edit-form" class="blog-form" :class="{ 'blog-form--fullscreen': blogFullscreen }" @submit.prevent="saveBlogPost">
                <details v-if="blogFullscreen" class="blog-meta-details" open>
                  <summary>Post details (title, excerpt, tags…)</summary>
                  <div class="blog-meta-details-grid">
                    <label class="blog-field blog-field--full">
                      <span class="blog-label">Title</span>
                      <input v-model="blogForm.title" type="text" required placeholder="Post title" />
                    </label>
                    <label class="blog-field blog-field--full">
                      <span class="blog-label">Excerpt</span>
                      <input v-model="blogForm.excerpt" type="text" placeholder="Brief summary for the blog list" />
                    </label>
                    <label class="blog-field blog-field--half">
                      <span class="blog-label">Tags</span>
                      <input v-model="blogForm.tagsStr" type="text" placeholder="childhood, funny, cheese (comma-separated)" />
                    </label>
                    <label class="blog-field blog-field--half">
                      <span class="blog-label">Status</span>
                      <select v-model="blogForm.status">
                        <option value="draft">Draft (not visible to readers)</option>
                        <option value="published">Published</option>
                      </select>
                    </label>
                    <fieldset v-if="blogForm.status === 'published'" class="publish-when">
                      <legend class="publish-when-heading">When</legend>
                      <label class="publish-when-option">
                        <input v-model="blogForm.publishWhen" type="radio" name="blog-publish-when-fs" value="now" />
                        <span>Post now</span>
                      </label>
                      <label class="publish-when-option">
                        <input v-model="blogForm.publishWhen" type="radio" name="blog-publish-when-fs" value="later" />
                        <span>Schedule for later</span>
                      </label>
                      <label v-if="blogForm.publishWhen === 'later'" class="publish-when-datetime">
                        Date and time
                        <input v-model="blogForm.scheduledFor" type="datetime-local" required :min="minDatetimeLocal" />
                      </label>
                    </fieldset>
                    <div class="blog-field blog-field--full">
                      <span class="blog-label">Cover image</span>
                      <div class="upload-row">
                        <input type="file" accept="image/*" @change="onBlogCoverChange" />
                        <DrivePickerBtn label="Cover from Drive" @picked="onDriveBlogCover" />
                      </div>
                      <img v-if="blogForm.coverPreview" :src="blogForm.coverPreview" class="blog-cover-preview" />
                    </div>
                  </div>
                </details>
                <template v-if="!blogFullscreen">
                  <label class="blog-field blog-field--full">
                    <span class="blog-label">Title</span>
                    <input v-model="blogForm.title" type="text" required placeholder="Post title" />
                  </label>
                  <label class="blog-field blog-field--full">
                    <span class="blog-label">Excerpt</span>
                    <input v-model="blogForm.excerpt" type="text" placeholder="Brief summary for the blog list" />
                  </label>
                  <label class="blog-field blog-field--half">
                    <span class="blog-label">Tags</span>
                    <input v-model="blogForm.tagsStr" type="text" placeholder="childhood, funny, cheese (comma-separated)" />
                  </label>
                  <label class="blog-field blog-field--half">
                    <span class="blog-label">Status</span>
                    <select v-model="blogForm.status">
                      <option value="draft">Draft (not visible to readers)</option>
                      <option value="published">Published</option>
                    </select>
                  </label>
                  <fieldset v-if="blogForm.status === 'published'" class="publish-when">
                    <legend class="publish-when-heading">When</legend>
                    <label class="publish-when-option">
                      <input v-model="blogForm.publishWhen" type="radio" name="blog-publish-when" value="now" />
                      <span>Post now</span>
                    </label>
                    <label class="publish-when-option">
                      <input v-model="blogForm.publishWhen" type="radio" name="blog-publish-when" value="later" />
                      <span>Schedule for later</span>
                    </label>
                    <label v-if="blogForm.publishWhen === 'later'" class="publish-when-datetime">
                      Date and time
                      <input v-model="blogForm.scheduledFor" type="datetime-local" required :min="minDatetimeLocal" />
                    </label>
                  </fieldset>
                  <div class="blog-field blog-field--full">
                    <span class="blog-label">Cover image</span>
                    <div class="upload-row">
                      <input type="file" accept="image/*" @change="onBlogCoverChange" />
                      <DrivePickerBtn label="Cover from Drive" @picked="onDriveBlogCover" />
                    </div>
                    <img v-if="blogForm.coverPreview" :src="blogForm.coverPreview" class="blog-cover-preview" />
                  </div>
                </template>
                <div class="blog-field blog-field--full blog-field--content">
                  <span class="blog-label">Content <span class="label-hint">— Type normally, press Enter for new lines. Paste or drag pictures to add them.</span></span>
                  <BlogEditor v-model="blogForm.content" :fullscreen="blogFullscreen" />
                </div>
                <div v-if="!blogFullscreen" class="blog-form-actions">
                  <button type="submit" :disabled="savingBlog">{{ savingBlog ? 'Saving...' : 'Save Post' }}</button>
                  <button type="button" @click="cancelBlogEdit">Cancel</button>
                  <button type="button" class="blog-fs-enter-btn-secondary" @click="enterBlogFullscreen">Full screen</button>
                  <p v-if="blogSuccess" class="success">{{ blogSuccess }}</p>
                  <p v-if="blogError" class="error">{{ blogError }}</p>
                </div>
                <div v-else class="blog-form-actions blog-form-actions--fs">
                  <p v-if="blogSuccess" class="success">{{ blogSuccess }}</p>
                  <p v-if="blogError" class="error">{{ blogError }}</p>
                </div>
              </form>
            </div>
          </Teleport>

          <!-- Blog list -->
           
          <div v-if="!blogEditing">
            <button class="toolbar-btn" @click="startNewBlogPost" style="margin-bottom: 1rem;">+ New Post</button>
            <div v-if="blogLoading" class="loading">Loading...</div>
            <ul v-else-if="blogPosts.length" class="admin-list">
              <li v-for="p in blogPosts" :key="p.id" class="admin-row" style="align-items: flex-start;">
                <img v-if="p.coverUrl" :src="p.coverUrl" :alt="p.title" style="width: 50px; height: 40px; object-fit: cover; border-radius: 4px; margin-right: 0.75rem;" />
                <div style="flex: 1; min-width: 0;">
                  <span style="font-weight: 700;">{{ p.title }}</span>
                  <span v-if="p.status === 'draft'" class="blog-status-badge draft">Draft</span>
                  <span v-else-if="isScheduledInFuture(p.scheduledFor)" class="blog-status-badge scheduled">Scheduled</span>
                  <span v-if="p.createdAt" style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">{{ formatDate(p.scheduledFor || p.createdAt) }}</span>
                  <p v-if="isScheduledInFuture(p.scheduledFor)" class="hint comic-schedule-hint">Goes live {{ formatDateTime(p.scheduledFor) }}</p>
                </div>
                <router-link v-if="p.status !== 'draft'" :to="`/blog/${p.slug || p.id}`" class="action-link" style="margin-right: 0.5rem;">View</router-link>
                <button class="action-btn edit-btn" @click="startBlogEdit(p)" style="margin-right: 0.5rem;">Edit</button>
                <button class="action-btn delete-btn" @click="deleteBlogPost(p)">Delete</button>
              </li>
            </ul>
            <p v-else style="color: var(--color-accent);">No blog posts yet.</p>
          </div>
      </section>

      <!-- Comics panel -->
      <section v-if="activeSection === 'videos'" class="admin-panel">
        <VideosAdmin />
      </section>

      <section v-if="activeSection === 'comics'" class="admin-panel comics-section">
        <div class="comics-section-header">
          <h2>Comics</h2>
          <div class="panel-actions">
            <button class="toolbar-btn" @click="showUpload = true">Upload Comic</button>
            <button
              type="button"
              class="action-btn"
              :disabled="backfill.running"
              @click="backfill.confirmOpen = true"
              title="Resize images on existing comics to shrink page load size"
            >Resize old comic images</button>
          </div>
        </div>

        <!-- Backfill confirm + progress -->
        <div v-if="backfill.confirmOpen" class="dialog-overlay" @click.self="backfill.confirmOpen = false">
          <div class="dialog">
            <div class="dialog-header">
              <h2>Resize existing comic images</h2>
              <button class="dialog-close" @click="backfill.confirmOpen = false" :disabled="backfill.running">&times;</button>
            </div>
            <div class="dialog-form">
              <p style="margin-top: 0;">
                Goes through every comic in <code>comics</code>, downloads each page image, and re-uploads
                a resized JPEG (max {{ COMIC_PAGE_MAX_WIDTH }}px wide) <em>only if</em> the resized version
                is meaningfully smaller. Skips pages that are already small.
              </p>
              <p>
                Pages that are already resized, or that fail to download, are left untouched —
                this operation is safe to interrupt and re-run.
              </p>
              <ul style="font-size: 0.9rem; margin: 0.5rem 0 1rem 1.2rem;">
                <li>Comics: <strong>{{ adminComics.length }}</strong></li>
                <li v-if="backfill.running || backfill.totalImages > 0">
                  Images processed: <strong>{{ backfill.processed }}/{{ backfill.totalImages }}</strong>
                </li>
                <li v-if="backfill.running || backfill.totalImages > 0">
                  Resized: <strong>{{ backfill.resized }}</strong> · Skipped: <strong>{{ backfill.skipped }}</strong> · Failed: <strong>{{ backfill.failed }}</strong>
                </li>
                <li v-if="backfill.currentTitle">Now processing: <em>{{ backfill.currentTitle }}</em></li>
              </ul>
              <div class="edit-actions">
                <button
                  type="button"
                  class="action-btn save-btn"
                  :disabled="backfill.running || !adminComics.length"
                  @click="runBackfill"
                >{{ backfill.running ? 'Running…' : 'Start' }}</button>
                <button
                  v-if="backfill.running"
                  type="button"
                  class="action-btn delete-btn"
                  @click="backfill.cancelRequested = true"
                >Stop</button>
                <button
                  v-else
                  type="button"
                  class="action-btn cancel-btn"
                  @click="backfill.confirmOpen = false"
                >Close</button>
              </div>
              <p v-if="backfill.error" class="error">{{ backfill.error }}</p>
              <p v-if="backfill.done && !backfill.running" class="success">Done — refresh comic pages to see the smaller images.</p>
            </div>
          </div>
        </div>

        <div v-if="adminComicsLoading" class="loading">Loading...</div>
        <div v-else class="comic-grid">
          <div v-for="c in adminComics" :key="c.id" class="comic-card" :class="{ 'comic-card--editing': editingId === c.id }">
            <template v-if="editingId !== c.id">
              <div class="comic-card-body">
                <img v-if="c.thumbnailUrl || c.coverUrl" :src="c.thumbnailUrl || c.coverUrl" class="comic-card-thumb" loading="lazy" />
                <div class="comic-card-info">
                  <h3 class="comic-card-title">
                    {{ c.title }}
                    <span v-if="isScheduledInFuture(c.scheduledFor)" class="blog-status-badge scheduled">Scheduled</span>
                  </h3>
                  <p v-if="isScheduledInFuture(c.scheduledFor)" class="hint comic-schedule-hint">
                    Goes live {{ formatDateTime(c.scheduledFor) }}
                  </p>
                  <div class="comic-card-actions">
                    <router-link
                      :to="`/comics/${c.slug || c.id}`"
                      class="action-link"
                      :title="isScheduledInFuture(c.scheduledFor) ? 'Not public until ' + formatDateTime(c.scheduledFor) : 'View on site'"
                    >View</router-link>
                    <button class="action-btn edit-btn" @click="startEdit(c)">Edit</button>
                    <button class="action-btn delete-btn" @click="deleteComic(c)">Delete</button>
                  </div>
                </div>
              </div>
            </template>
            <template v-else>
              <form class="edit-form" @submit.prevent="saveEdit(c.id)">
                <label>Title <input v-model="editForm.title" type="text" required /></label>
                <label>Description <textarea v-model="editForm.description" rows="2"></textarea></label>
                <div class="publish-when">
                  <span class="publish-when-heading">When</span>
                  <label class="publish-when-option">
                    <input v-model="editForm.publishWhen" type="radio" name="edit-publish-when" value="now" />
                    Post now
                  </label>
                  <label class="publish-when-option">
                    <input v-model="editForm.publishWhen" type="radio" name="edit-publish-when" value="later" />
                    Schedule for later
                  </label>
                  <label v-if="editForm.publishWhen === 'later'">
                    Date and time
                    <input v-model="editForm.scheduledFor" type="datetime-local" required :min="minDatetimeLocal" />
                  </label>
                  <p v-if="editForm.publishWhen === 'later' && !isScheduledInFuture(c.scheduledFor)" class="hint comic-schedule-hint">
                    This hides the comic on the site until that time.
                  </p>
                </div>

                <!-- Existing pages: edit each in place without re-uploading the whole comic -->
                <div v-if="c.imageUrls?.length && editForm.pageFiles.length === 0" class="page-texts-section">
                  <span class="page-texts-label">Existing pages ({{ c.imageUrls.length }}) — edit in place:</span>
                  <div v-for="(url, i) in c.imageUrls" :key="`existing-${i}`" class="pending-page-row">
                    <img :src="url" class="pending-page-thumb" loading="lazy" :alt="`Page ${i + 1}`" />
                    <span class="pending-page-label">Page {{ i + 1 }}</span>
                    <input
                      v-model="editForm.pageTexts[i]"
                      type="text"
                      :placeholder="`Caption for page ${i + 1}`"
                      class="page-text-input"
                    />
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="editingPageBusy.comicId === c.id || i === 0"
                      :title="`Move page ${i + 1} up`"
                      @click="moveExistingPage(c, i, -1)"
                    >↑</button>
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="editingPageBusy.comicId === c.id || i === c.imageUrls.length - 1"
                      :title="`Move page ${i + 1} down`"
                      @click="moveExistingPage(c, i, 1)"
                    >↓</button>
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="editingPageBusy.comicId === c.id"
                      :title="`Crop page ${i + 1}`"
                      @click="cropExistingPage(c, i)"
                    >{{ editingPageBusy.comicId === c.id && editingPageBusy.index === i && editingPageBusy.kind === 'crop' ? '…' : 'Crop' }}</button>
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="editingPageBusy.comicId === c.id"
                      :title="`Split page ${i + 1} into multiple pages`"
                      @click="splitExistingPage(c, i)"
                    >{{ editingPageBusy.comicId === c.id && editingPageBusy.index === i && editingPageBusy.kind === 'split' ? '…' : 'Split' }}</button>
                    <button
                      type="button"
                      class="action-btn delete-btn"
                      :disabled="editingPageBusy.comicId === c.id"
                      :title="`Delete page ${i + 1}`"
                      @click="deleteExistingPage(c, i)"
                    >{{ editingPageBusy.comicId === c.id && editingPageBusy.index === i && editingPageBusy.kind === 'delete' ? '…' : 'Delete' }}</button>
                  </div>
                  <div class="page-texts-actions">
                    <button
                      type="button"
                      class="action-btn delete-btn"
                      :disabled="editingPageBusy.comicId === c.id"
                      @click="deleteAllPages(c)"
                    >{{ editingPageBusy.comicId === c.id && editingPageBusy.kind === 'delete-all' ? 'Deleting…' : 'Delete all pages' }}</button>
                  </div>
                  <p class="hint">Crop/Split/Delete saves immediately to this comic. Use "Add pages" below to append more pages.</p>
                </div>

                <div class="upload-row">
                  <label>Replace cover image <input type="file" accept="image/*" @change="onEditCoverChange" /></label>
                  <DrivePickerBtn label="Cover from Drive" @picked="onDriveEditCover" />
                </div>
                <div v-if="editForm.coverFile" class="pending-page-row">
                  <img :src="fileThumbUrl(editForm.coverFile)" class="pending-page-thumb" alt="New cover preview" />
                  <span class="pending-page-label">New cover · {{ editForm.coverFile.name }}</span>
                  <button type="button" class="action-btn" @click="cropPendingEditCover">Crop</button>
                  <button type="button" class="action-btn delete-btn" @click="editForm.coverFile = null">Remove</button>
                </div>

                <div class="upload-row">
                  <label>Add pages <input type="file" accept="image/*" multiple @change="onEditPagesChange" /></label>
                  <DrivePickerBtn label="Pages from Drive" multiple @picked="onDriveEditPages" />
                </div>
                <div class="upload-row">
                  <label class="pdf-upload-label">
                    Or add pages from a PDF
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      :disabled="pdfConvert.running"
                      @change="onEditPagesPdfChange"
                    />
                  </label>
                  <span v-if="pdfConvert.running && pdfConvert.target === 'edit'" class="pdf-progress">
                    Converting PDF… {{ pdfConvert.done }}/{{ pdfConvert.total || '?' }}
                  </span>
                </div>
                <div v-if="editForm.pageFiles.length" class="page-texts-section">
                  <span class="page-texts-label">New pages ({{ editForm.pageFiles.length }}) — will be ADDED after existing pages on Save:</span>
                  <div v-for="(file, i) in editForm.pageFiles" :key="`new-${i}`" class="pending-page-row">
                    <img :src="fileThumbUrl(file)" class="pending-page-thumb" :alt="`Page ${i + 1} preview`" />
                    <span class="pending-page-label">Page {{ i + 1 }} · {{ file.name }}</span>
                    <input
                      v-model="editForm.pageTexts[i]"
                      type="text"
                      :placeholder="`Caption for page ${i + 1}`"
                      class="page-text-input"
                    />
                    <button type="button" class="action-btn" :disabled="i === 0" :title="`Move page ${i + 1} up`" @click="movePendingEditPage(i, -1)">↑</button>
                    <button type="button" class="action-btn" :disabled="i === editForm.pageFiles.length - 1" :title="`Move page ${i + 1} down`" @click="movePendingEditPage(i, 1)">↓</button>
                    <button type="button" class="action-btn" :title="`Crop page ${i + 1}`" @click="cropPendingEditPage(i)">Crop</button>
                    <button type="button" class="action-btn" :title="`Split page ${i + 1}`" @click="splitPendingEditPage(i)">Split</button>
                    <button type="button" class="action-btn delete-btn" :title="`Remove`" @click="removePendingEditPage(i)">×</button>
                  </div>
                </div>
                <div v-else-if="!c.imageUrls?.length" class="page-texts-section">
                  <p class="hint">No pages yet.</p>
                </div>
                <div class="edit-actions">
                  <button type="submit" class="action-btn save-btn" :disabled="saving">
                    {{ saving ? 'Saving...' : (editForm.publishWhen === 'later' ? 'Save & schedule' : 'Save') }}
                  </button>
                  <button type="button" class="action-btn cancel-btn" @click="cancelEdit">Cancel</button>
                </div>
              </form>
            </template>
          </div>
        </div>
      </section>
      </div>
    </div>

    <!-- Shared cropper modal: opened via openCropper({...}) -->
    <ImageCropperModal
      v-if="cropperState.open"
      :source="cropperState.source"
      :mode="cropperState.mode"
      :title="cropperState.title"
      :original-filename="cropperState.filename"
      @save="onCropperSaved"
      @cancel="closeCropper"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BlogEditor from '@/components/BlogEditor.vue'
import DrivePickerBtn from '@/components/DrivePickerBtn.vue'
import HomeLayoutEditor from '@/components/admin/HomeLayoutEditor.vue'
import VideosAdmin from '@/components/admin/VideosAdmin.vue'
import { app, auth, db } from '@/firebase'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import {
  collection,
  collectionGroup,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  addDoc,
  doc as firestoreDoc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  getCountFromServer,
  Timestamp
} from 'firebase/firestore'
import { useSiteSettings, loadSiteSettings, saveSiteSettings, defaultHomeSections } from '@/composables/useSiteSettings'
import {
  defaultTheme,
  FONT_OPTIONS,
  THEME_PRESETS,
  useTheme,
  loadTheme,
  saveTheme,
  applyTheme,
  loadCustomPresets,
  saveCustomPreset,
  deleteCustomPreset
} from '@/composables/useTheme'
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'
import { isScheduledInFuture } from '@/utils/publishAt'
import ImageCropperModal from '@/components/ImageCropperModal.vue'

const storage = getStorage(app)

const user = ref(null)
const isAdmin = ref(false)
const checkingAdmin = ref(false)
const authLoading = ref(false)
const authError = ref('')
const adminEmails = ref([])
const newAdminEmail = ref('')
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')
const adminComics = ref([])
const adminComicsLoading = ref(false)
const savingSiteText = ref(false)
const siteTextSuccess = ref('')
const siteTextError = ref('')
const heroImageUploading = ref(false)
const editingId = ref(null)
const saving = ref(false)
const editForm = ref({
  title: '',
  description: '',
  coverFile: null,
  pageFiles: [],
  pageTexts: [],
  publishWhen: 'now',
  scheduledFor: ''
})
const emailConfig = ref({ senderEmail: '', senderAppPassword: '' })
const savingEmailConfig = ref(false)
const emailConfigSuccess = ref('')
const newsletter = ref({ subject: '', message: '' })
const sendingNewsletter = ref(false)
const newsletterResult = ref('')
const sendingDigest = ref(false)
const digestResult = ref('')
const DIGEST_COPY_DEFAULTS = {
  subjectOne: 'New this week: {title}',
  subjectMany: 'This week from {siteName}',
  intro: "Here's what went up this week:",
  extraMessage: '',
  clearExtraAfterSend: false
}
const digestForm = ref({ ...DIGEST_COPY_DEFAULTS })
const savingDigestCopy = ref(false)
const digestCopySuccess = ref('')
const digestCopyError = ref('')

function fillDigestTemplate(str, vars) {
  return String(str || '')
    .replace(/\{title\}/g, vars.title || '')
    .replace(/\{siteName\}/g, vars.siteName || '')
}

const digestPreview = computed(() => {
  const siteName = siteForm.value.siteName || 'Prehistoric Sock Squirrel'
  const sample = { title: 'Sock Times', siteName }
  const one = (digestForm.value.subjectOne || '').trim() || DIGEST_COPY_DEFAULTS.subjectOne
  const many = (digestForm.value.subjectMany || '').trim() || DIGEST_COPY_DEFAULTS.subjectMany
  const intro = (digestForm.value.intro || '').trim() || DIGEST_COPY_DEFAULTS.intro
  return {
    siteName,
    subjectOne: fillDigestTemplate(one, sample),
    subjectMany: fillDigestTemplate(many, sample),
    intro,
    extra: (digestForm.value.extraMessage || '').trim()
  }
})
const showSiteText = ref(false)
const showUpload = ref(false)
const showEmailSettings = ref(false)
const showNewsletter = ref(false)
const showManageAdmins = ref(false)
const showSubscribers = ref(false)
const subscribers = ref([])
const subscribersLoading = ref(false)
const subscriberCount = ref(0)
const modComments = ref([])
const commentsLoading = ref(false)
const blockedUsers = ref([])
const blockedEmails = ref([])
const blockedDomains = ref([])
const blockInput = ref('')

// Emails blocked on their own (not already covered by a blocked person), so the
// same person isn't listed twice in the moderation UI.
const standaloneBlockedEmails = computed(() => {
  const personEmails = new Set(
    blockedUsers.value.map(u => (u.email || '').toLowerCase()).filter(Boolean)
  )
  return blockedEmails.value.filter(e => !personEmails.has(e.id))
})

// Moderation panel: filtering, search, and pagination.
const COMMENT_PAGE_SIZE = 50
const commentFilter = ref('all') // 'all' | 'visible' | 'hidden'
const commentSearch = ref('')
const commentsCursor = ref(null)
const commentsHasMore = ref(false)
const commentsLoadingMore = ref(false)

const filteredComments = computed(() => {
  const term = commentSearch.value.trim().toLowerCase()
  return modComments.value.filter(c => {
    if (commentFilter.value === 'visible' && c.status === 'hidden') return false
    if (commentFilter.value === 'hidden' && c.status !== 'hidden') return false
    if (!term) return true
    return (
      (c.authorName || '').toLowerCase().includes(term) ||
      (c.authorEmail || '').toLowerCase().includes(term) ||
      (c.text || '').toLowerCase().includes(term) ||
      (c.parentTitle || '').toLowerCase().includes(term)
    )
  })
})

const hiddenCommentCount = computed(() => modComments.value.filter(c => c.status === 'hidden').length)
const route = useRoute()
const router = useRouter()
const activeSection = ref('dashboard')

// ----- Theme -----
const fontOptions = FONT_OPTIONS
const themePresets = THEME_PRESETS
const { customPresets } = useTheme()
const themeForm = ref({ ...defaultTheme })
const savingTheme = ref(false)
const themeSuccess = ref('')
const newPresetName = ref('')

// ----- Home page section layout -----
const homeSections = ref([])

const showShop = ref(false)
const showBlog = ref(false)
const showTrash = ref(false)
const trashItems = ref([])
const trashLoading = ref(false)
const blogEditing = ref(false)
const blogEditingId = ref(null)
const blogFullscreen = ref(false)
const blogLoading = ref(false)
const blogPosts = ref([])
const savingBlog = ref(false)
const blogSuccess = ref('')
const blogError = ref('')
const blogForm = ref({
  title: '',
  excerpt: '',
  content: '',
  tagsStr: '',
  status: 'published',
  publishWhen: 'now',
  scheduledFor: '',
  coverFile: null,
  coverPreview: null
})
const shopProducts = ref([])
const shopLoading = ref(false)
const savingProduct = ref(false)
const productSuccess = ref('')
const editingProductId = ref(null)
const productForm = ref({ title: '', description: '', price: '', buyUrl: '', imageFile: null })

const siteForm = ref({
  siteName: '',
  heroTitle: '',
  heroSubtitle: '',
  heroImageUrl: '',
  heroImagePlacement: 'none',
  emptyComicsMessage: '',
  subscribeIntro: '',
  subscribeSuccessMessage: '',
  footerText: '',
  contactEmail: ''
})
const heroImageFile = ref(null)
const heroImagePreview = ref('')

function buildSiteSettingsPayload() {
  const placement = siteForm.value.heroImagePlacement || 'none'
  return {
    siteName: siteForm.value.siteName,
    heroTitle: siteForm.value.heroTitle,
    heroSubtitle: siteForm.value.heroSubtitle,
    heroImageUrl: placement === 'none' ? '' : (siteForm.value.heroImageUrl || ''),
    heroImagePlacement: placement,
    emptyComicsMessage: siteForm.value.emptyComicsMessage,
    subscribeIntro: siteForm.value.subscribeIntro,
    subscribeSuccessMessage: siteForm.value.subscribeSuccessMessage,
    footerText: siteForm.value.footerText,
    contactEmail: siteForm.value.contactEmail,
    homeSections: homeSections.value
  }
}

async function uploadHeroImageFile(file) {
  heroImageUploading.value = true
  siteTextError.value = ''
  try {
    const sRef = storageRef(storage, 'blog/site/hero.jpg')
    const resized = await resizeImage(file, 1600, 0.85)
    await uploadBytes(sRef, resized, { contentType: 'image/jpeg' })
    const url = await getDownloadURL(sRef)
    siteForm.value.heroImageUrl = url
    heroImagePreview.value = url
    heroImageFile.value = null
    await saveSiteSettings({
      ...buildSiteSettingsPayload(),
      heroImageUrl: url
    })
    return url
  } finally {
    heroImageUploading.value = false
  }
}

const form = ref({
  title: '',
  description: '',
  coverFile: null,
  pageFiles: [],
  pageTexts: [],
  publishWhen: 'now',
  scheduledFor: ''
})

const minDatetimeLocal = computed(() => formatDatetimeForInput(new Date()))

function emptyComicForm() {
  return {
    title: '',
    description: '',
    coverFile: null,
    pageFiles: [],
    pageTexts: [],
    publishWhen: 'now',
    scheduledFor: ''
  }
}

function scheduledTimestampFromForm(publishWhen, scheduledForStr) {
  if (publishWhen !== 'later') return null
  if (!scheduledForStr) throw new Error('Pick a date and time to schedule this.')
  const d = new Date(scheduledForStr)
  if (Number.isNaN(d.getTime())) throw new Error('That date and time is not valid.')
  if (d <= new Date()) throw new Error('Pick a future date and time.')
  return Timestamp.fromDate(d)
}

onMounted(async () => {
  await loadSiteSettings()
  const { settings } = useSiteSettings()
  const s = settings.value || {}
  siteForm.value = {
    siteName: s.siteName ?? '',
    heroTitle: s.heroTitle ?? '',
    heroSubtitle: s.heroSubtitle ?? '',
    heroImageUrl: s.heroImageUrl ?? '',
    heroImagePlacement: s.heroImagePlacement ?? 'none',
    emptyComicsMessage: s.emptyComicsMessage ?? '',
    subscribeIntro: s.subscribeIntro ?? '',
    subscribeSuccessMessage: s.subscribeSuccessMessage ?? '',
    footerText: s.footerText ?? '',
    contactEmail: s.contactEmail ?? ''
  }
  heroImageFile.value = null
  heroImagePreview.value = s.heroImageUrl ?? ''
  const savedSections = (s.homeSections && s.homeSections.length) ? s.homeSections : defaultHomeSections
  homeSections.value = savedSections.map((sec) => {
    if (sec.type === 'text') {
      return { id: sec.id, type: 'text', visible: sec.visible !== false, title: sec.title || '', body: sec.body || '' }
    }
    if (sec.type === 'image') {
      return { id: sec.id, type: 'image', visible: sec.visible !== false, imageUrl: sec.imageUrl || '', caption: sec.caption || '', link: sec.link || '' }
    }
    return {
      id: sec.id,
      visible: sec.visible !== false,
      ...(sec.id !== 'hero' ? { count: sec.count || 3 } : {})
    }
  })
  const savedTheme = await loadTheme()
  themeForm.value = { ...savedTheme }
  loadCustomPresets()
  onAuthStateChanged(auth, async (u) => {
    user.value = u
    isAdmin.value = false
    if (u) {
      checkingAdmin.value = true
      try {
        const snap = await getDoc(firestoreDoc(db, 'admins', u.email))
        isAdmin.value = snap.exists()
      } catch (err) {
        console.error('Admin check error:', err)
      } finally {
        checkingAdmin.value = false
      }
      if (isAdmin.value) {
        loadAdminComics()
        loadEmailConfig()
        loadAdminList()
        loadSubscriberCount()
        syncAdminFromRoute()
      }
    }
  })
})

watch(
  () => [route.query.section, route.query.edit],
  () => {
    if (isAdmin.value) syncAdminFromRoute()
  }
)

onBeforeUnmount(() => {
  if (blogFullscreen.value) document.body.style.overflow = ''
})

function enterBlogFullscreen() {
  blogFullscreen.value = true
  document.body.style.overflow = 'hidden'
}

function exitBlogFullscreen() {
  blogFullscreen.value = false
  document.body.style.overflow = ''
}

async function signInWithGoogle() {
  authLoading.value = true
  authError.value = ''
  try {
    const provider = new GoogleAuthProvider()
    await signInWithPopup(auth, provider)
  } catch (err) {
    authError.value = err.message || 'Sign in failed'
  } finally {
    authLoading.value = false
  }
}

function logout() {
  signOut(auth)
}

// Sidebar navigation: update URL so browser back/forward restores the panel (and blog edit).
function selectSection(name) {
  if (name === 'dashboard') {
    router.push({ path: '/admin' })
  } else {
    router.push({ path: '/admin', query: { section: name } })
  }
}

async function syncAdminFromRoute() {
  const section = typeof route.query.section === 'string' ? route.query.section : 'dashboard'
  activeSection.value = section

  if (section === 'blog') {
    showBlog.value = true
    await loadBlogPosts()
    applyBlogEditFromRoute()
  } else {
    blogEditing.value = false
    blogEditingId.value = null
  }

  if (section === 'shop') await openShop()
  else if (section === 'subscribers') await openSubscribers()
  else if (section === 'digest') await loadDigestCopy()
  else if (section === 'comments') await openComments()
  else if (section === 'trash') await openTrash()
}

function resetBlogFormEmpty() {
  blogForm.value = {
    title: '',
    excerpt: '',
    content: '',
    tagsStr: '',
    status: 'published',
    publishWhen: 'now',
    scheduledFor: '',
    coverFile: null,
    coverPreview: null
  }
}

function fillBlogFormFromPost(post) {
  const tags = post.tags
  const scheduled = isScheduledInFuture(post.scheduledFor)
  blogForm.value = {
    title: post.title || '',
    excerpt: post.excerpt || '',
    content: post.content || '',
    tagsStr: Array.isArray(tags) ? tags.join(', ') : '',
    status: post.status || 'published',
    publishWhen: scheduled ? 'later' : 'now',
    scheduledFor: scheduled ? formatDatetimeForInput(post.scheduledFor) : '',
    coverFile: null,
    coverPreview: post.coverUrl || null
  }
}

function applyBlogEditFromRoute() {
  const edit = route.query.edit
  if (edit === 'new') {
    blogEditing.value = true
    blogEditingId.value = null
    blogSuccess.value = ''
    blogError.value = ''
    resetBlogFormEmpty()
    return
  }
  if (typeof edit === 'string' && edit) {
    const post = blogPosts.value.find(p => p.id === edit)
    if (post) {
      blogEditing.value = true
      blogEditingId.value = post.id
      blogSuccess.value = ''
      blogError.value = ''
      fillBlogFormFromPost(post)
    } else {
      blogEditing.value = false
      blogEditingId.value = null
      exitBlogFullscreen()
    }
    return
  }
  blogEditing.value = false
  blogEditingId.value = null
  exitBlogFullscreen()
}

// Live-preview the theme as the admin edits it. Persisted only on Save.
watch(themeForm, (t) => applyTheme(t), { deep: true })

function applyPreset(preset) {
  const { name, ...colors } = preset
  themeForm.value = { ...defaultTheme, ...colors }
}

async function saveCurrentAsPreset() {
  const name = newPresetName.value.trim()
  if (!name) {
    alert('Give the preset a name first.')
    return
  }
  const exists = customPresets.value.some((p) => p.name === name)
  if (exists && !confirm(`A preset named "${name}" exists. Overwrite it?`)) return
  try {
    await saveCustomPreset({ name, ...themeForm.value })
    newPresetName.value = ''
    themeSuccess.value = `Preset "${name}" saved!`
    setTimeout(() => (themeSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save preset error:', err)
    alert('Failed to save preset: ' + (err.message || err))
  }
}

async function removeCustomPreset(name) {
  if (!confirm(`Delete preset "${name}"?`)) return
  try {
    await deleteCustomPreset(name)
  } catch (err) {
    console.error('Delete preset error:', err)
    alert('Failed to delete preset: ' + (err.message || err))
  }
}

async function saveThemeSettings() {
  savingTheme.value = true
  themeSuccess.value = ''
  try {
    await saveTheme(themeForm.value)
    themeSuccess.value = 'Theme saved!'
    setTimeout(() => (themeSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save theme error:', err)
    alert('Failed to save theme: ' + (err.message || err))
  } finally {
    savingTheme.value = false
  }
}

// Revert the form (and live preview) to the last saved theme.
async function resetThemeForm() {
  const saved = await loadTheme()
  themeForm.value = { ...saved }
}

function onCoverChange(e) {
  const file = e.target.files?.[0]
  form.value.coverFile = file || null
}

function onPagesChange(e) {
  const files = e.target.files
  const arr = files ? Array.from(files) : []
  form.value.pageFiles = arr
  form.value.pageTexts = Array(arr.length).fill('')
}

// Tracks PDF -> images conversion so the UI can show progress and disable
// the relevant form while it runs. `target` is 'new' or 'edit'.
const pdfConvert = ref({ running: false, target: null, done: 0, total: 0 })

async function convertPdfFile(file) {
  // Lazy-load pdfjs (~380 KB) only when a PDF is actually chosen, so it
  // doesn't bloat the admin bundle for the common image-upload case.
  const { pdfToImages } = await import('@/utils/pdfToImages')
  return pdfToImages(file, {
    targetWidth: COMIC_PAGE_MAX_WIDTH,
    quality: COMIC_PAGE_QUALITY,
    onProgress: (done, total) => {
      pdfConvert.value.done = done
      pdfConvert.value.total = total
    }
  })
}

async function onPagesPdfChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    alert('Please choose a PDF file.')
    return
  }
  pdfConvert.value = { running: true, target: 'new', done: 0, total: 0 }
  try {
    const images = await convertPdfFile(file)
    if (!images.length) {
      alert('That PDF has no pages.')
      return
    }
    // Append to any pages already queued, so a PDF + extra images can mix.
    form.value.pageFiles = [...form.value.pageFiles, ...images]
    form.value.pageTexts = [
      ...form.value.pageTexts,
      ...Array(images.length).fill('')
    ]
  } catch (err) {
    console.error('PDF conversion failed:', err)
    alert('Could not read that PDF: ' + (err.message || err))
  } finally {
    pdfConvert.value = { running: false, target: null, done: 0, total: 0 }
  }
}

async function onEditPagesPdfChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    alert('Please choose a PDF file.')
    return
  }
  pdfConvert.value = { running: true, target: 'edit', done: 0, total: 0 }
  try {
    const images = await convertPdfFile(file)
    if (!images.length) {
      alert('That PDF has no pages.')
      return
    }
    // Align captions with the current "new pages" set (startEdit seeds
    // pageTexts with the existing-page captions, which don't apply here).
    const base = editForm.value.pageFiles.map((_, i) => editForm.value.pageTexts[i] || '')
    editForm.value.pageFiles = [...editForm.value.pageFiles, ...images]
    editForm.value.pageTexts = [...base, ...Array(images.length).fill('')]
  } catch (err) {
    console.error('PDF conversion failed:', err)
    alert('Could not read that PDF: ' + (err.message || err))
  } finally {
    pdfConvert.value = { running: false, target: null, done: 0, total: 0 }
  }
}

function onDriveCover(files) {
  if (files.length > 0) {
    form.value.coverFile = files[0]
  }
}

function onDrivePages(files) {
  if (files.length > 0) {
    form.value.pageFiles = files
    form.value.pageTexts = Array(files.length).fill('')
  }
}

function onDriveEditCover(files) {
  if (files.length > 0) {
    editForm.value.coverFile = files[0]
  }
}

function onDriveEditPages(files) {
  if (files.length > 0) {
    editForm.value.pageFiles = files
    editForm.value.pageTexts = Array(files.length).fill('')
  }
}

function onDriveBlogCover(files) {
  if (files.length > 0) {
    const file = files[0]
    blogForm.value.coverFile = file
    blogForm.value.coverPreview = URL.createObjectURL(file)
  }
}

function onDriveProductImage(files) {
  if (files.length > 0) {
    productForm.value.imageFile = files[0]
  }
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Comic page resize target. 1600px wide @ 0.85 quality is plenty for screen
// reading (typical viewer width is 720–1200px) and shrinks iPhone/scan-quality
// originals from ~3-8 MB down to ~150-500 KB, often a 10x+ reduction.
const COMIC_PAGE_MAX_WIDTH = 1600
const COMIC_PAGE_QUALITY = 0.85

/**
 * Returns { blob, contentType, fileName } for a comic page upload, resized to
 * COMIC_PAGE_MAX_WIDTH if possible. Falls back to the original file (as a
 * Blob) if resize fails — this happens for formats Canvas can't decode
 * (e.g. HEIC on non-Safari browsers) or if the image is corrupt.
 */
async function prepareComicPageUpload(file) {
  try {
    const blob = await resizeImage(file, COMIC_PAGE_MAX_WIDTH, COMIC_PAGE_QUALITY)
    // Force .jpg extension since resizeImage outputs JPEG regardless of input.
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'page'
    return { blob, contentType: 'image/jpeg', fileName: `${baseName}.jpg` }
  } catch (err) {
    console.warn(`Resize failed for ${file.name}, uploading original:`, err)
    return { blob: file, contentType: file.type || 'image/jpeg', fileName: file.name }
  }
}

// ----- Cropper modal state -----
// Single shared modal driven by `cropperState`. Callers open it via
// openCropper({...}) and pass an onSave callback that decides what to do with
// the resulting cropped/split files.
const cropperState = ref({
  open: false,
  source: null,
  mode: 'single',
  filename: 'page.jpg',
  title: '',
  onSave: null
})

function openCropper({ source, mode = 'single', filename = 'page.jpg', title = '', onSave }) {
  cropperState.value = { open: true, source, mode, filename, title, onSave }
}

function closeCropper() {
  cropperState.value = {
    open: false, source: null, mode: 'single',
    filename: 'page.jpg', title: '', onSave: null
  }
}

function onCropperSaved(files) {
  const cb = cropperState.value.onSave
  closeCropper()
  if (cb) cb(files)
}

function fileThumbUrl(file) {
  if (!file) return ''
  return URL.createObjectURL(file)
}

// Cleanup function for revoking thumb URLs when files change. Caller can keep
// a ref of created URLs and call this; for simplicity we use createObjectURL
// inline and rely on browser GC, since these are short-lived admin views.

// Crop a *pre-upload* File from form.pageFiles in place.
function cropPendingPage(index) {
  const file = form.value.pageFiles[index]
  if (!file) return
  openCropper({
    source: file,
    mode: 'single',
    filename: file.name,
    title: `Crop page ${index + 1}`,
    onSave: (out) => {
      if (!out?.length) return
      const next = [...form.value.pageFiles]
      next[index] = out[0]
      form.value.pageFiles = next
    }
  })
}

// Split a *pre-upload* File into multiple pages, replacing it.
function splitPendingPage(index) {
  const file = form.value.pageFiles[index]
  if (!file) return
  openCropper({
    source: file,
    mode: 'multi',
    filename: file.name,
    title: `Split page ${index + 1} into multiple pages`,
    onSave: (out) => {
      if (!out?.length) return
      const next = [...form.value.pageFiles]
      next.splice(index, 1, ...out)
      const nextTexts = [...form.value.pageTexts]
      const oldText = nextTexts[index] || ''
      nextTexts.splice(index, 1, oldText, ...Array(out.length - 1).fill(''))
      form.value.pageFiles = next
      form.value.pageTexts = nextTexts
    }
  })
}

function removePendingPage(index) {
  const next = [...form.value.pageFiles]
  next.splice(index, 1)
  const nextTexts = [...form.value.pageTexts]
  nextTexts.splice(index, 1)
  form.value.pageFiles = next
  form.value.pageTexts = nextTexts
}

function movePendingPage(index, delta) {
  const target = index + delta
  if (target < 0 || target >= form.value.pageFiles.length) return
  const files = [...form.value.pageFiles]
  ;[files[index], files[target]] = [files[target], files[index]]
  const texts = [...form.value.pageTexts]
  while (texts.length < files.length) texts.push('')
  ;[texts[index], texts[target]] = [texts[target], texts[index]]
  form.value.pageFiles = files
  form.value.pageTexts = texts
}

function cropPendingCover() {
  const file = form.value.coverFile
  if (!file) return
  openCropper({
    source: file,
    mode: 'single',
    filename: file.name,
    title: 'Crop cover',
    onSave: (out) => {
      if (out?.[0]) form.value.coverFile = out[0]
    }
  })
}

// ----- Edit-form pre-upload crop/split (mirrors the create-form helpers) -----
function cropPendingEditPage(index) {
  const file = editForm.value.pageFiles[index]
  if (!file) return
  openCropper({
    source: file,
    mode: 'single',
    filename: file.name,
    title: `Crop page ${index + 1}`,
    onSave: (out) => {
      if (!out?.length) return
      const next = [...editForm.value.pageFiles]
      next[index] = out[0]
      editForm.value.pageFiles = next
    }
  })
}

function splitPendingEditPage(index) {
  const file = editForm.value.pageFiles[index]
  if (!file) return
  openCropper({
    source: file,
    mode: 'multi',
    filename: file.name,
    title: `Split page ${index + 1} into multiple pages`,
    onSave: (out) => {
      if (!out?.length) return
      const next = [...editForm.value.pageFiles]
      next.splice(index, 1, ...out)
      const nextTexts = [...editForm.value.pageTexts]
      const oldText = nextTexts[index] || ''
      nextTexts.splice(index, 1, oldText, ...Array(out.length - 1).fill(''))
      editForm.value.pageFiles = next
      editForm.value.pageTexts = nextTexts
    }
  })
}

function removePendingEditPage(index) {
  const next = [...editForm.value.pageFiles]
  next.splice(index, 1)
  const nextTexts = [...editForm.value.pageTexts]
  nextTexts.splice(index, 1)
  editForm.value.pageFiles = next
  editForm.value.pageTexts = nextTexts
}

function movePendingEditPage(index, delta) {
  const target = index + delta
  if (target < 0 || target >= editForm.value.pageFiles.length) return
  const files = [...editForm.value.pageFiles]
  ;[files[index], files[target]] = [files[target], files[index]]
  const texts = [...editForm.value.pageTexts]
  while (texts.length < files.length) texts.push('')
  ;[texts[index], texts[target]] = [texts[target], texts[index]]
  editForm.value.pageFiles = files
  editForm.value.pageTexts = texts
}

function cropPendingEditCover() {
  const file = editForm.value.coverFile
  if (!file) return
  openCropper({
    source: file,
    mode: 'single',
    filename: file.name,
    title: 'Crop cover',
    onSave: (out) => {
      if (out?.[0]) editForm.value.coverFile = out[0]
    }
  })
}

// ----- Editing an *already-uploaded* page of an existing comic -----
const editingPageBusy = ref({ comicId: null, index: null, kind: null })

async function cropExistingPage(comic, index) {
  const url = comic.imageUrls?.[index]
  if (!url) return
  openCropper({
    source: url,
    mode: 'single',
    filename: `page_${index + 1}.jpg`,
    title: `Crop page ${index + 1} of "${comic.title}"`,
    onSave: async (out) => {
      if (!out?.length) return
      editingPageBusy.value = { comicId: comic.id, index, kind: 'crop' }
      try {
        const prepared = await prepareComicPageUpload(out[0])
        const newPath = `comics/${comic.id}/edited_${Date.now()}_p${index + 1}_${prepared.fileName}`
        const sRef = storageRef(storage, newPath)
        await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
        const newUrl = await getDownloadURL(sRef)

        const nextUrls = [...comic.imageUrls]
        nextUrls[index] = newUrl
        const updates = { imageUrls: nextUrls }
        // If we just replaced the cover (index 0), update cover + regenerate
        // the thumbnail too — otherwise the list view will keep showing the
        // pre-crop thumbnail.
        if (index === 0) {
          updates.coverUrl = newUrl
          try {
            const thumbBlob = await resizeImage(out[0])
            const thumbPath = `comics/${comic.id}/thumb_cover_${Date.now()}.jpg`
            const thumbRef = storageRef(storage, thumbPath)
            await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
            updates.thumbnailUrl = await getDownloadURL(thumbRef)
          } catch (err) {
            console.error('Thumbnail regenerate failed:', err)
          }
        }
        await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
        // Reflect locally so the admin list re-renders without a reload
        comic.imageUrls = nextUrls
        if (updates.coverUrl) comic.coverUrl = updates.coverUrl
        if (updates.thumbnailUrl) comic.thumbnailUrl = updates.thumbnailUrl
      } catch (err) {
        console.error('Crop save failed:', err)
        alert('Could not save crop: ' + (err.message || err))
      } finally {
        editingPageBusy.value = { comicId: null, index: null, kind: null }
      }
    }
  })
}

// ----- Backfill: resize already-uploaded comic images in place -----
// Skip images smaller than this threshold (likely already resized). 600 KB
// is a comfortable cutoff: a 1600px-wide JPEG at 0.85 quality is typically
// 150-500 KB; anything noticeably bigger is worth reprocessing.
const BACKFILL_SKIP_THRESHOLD_BYTES = 600 * 1024
// Only commit the resize if the new file is at least this much smaller,
// otherwise we'd churn storage for no real benefit.
const BACKFILL_MIN_SHRINK_RATIO = 0.85

const backfill = ref({
  confirmOpen: false,
  running: false,
  cancelRequested: false,
  done: false,
  processed: 0,
  totalImages: 0,
  resized: 0,
  skipped: 0,
  failed: 0,
  currentTitle: '',
  error: ''
})

async function runBackfill() {
  if (backfill.value.running) return
  backfill.value = {
    confirmOpen: true,
    running: true,
    cancelRequested: false,
    done: false,
    processed: 0,
    totalImages: adminComics.value.reduce((n, c) => n + (c.imageUrls?.length || 0), 0),
    resized: 0,
    skipped: 0,
    failed: 0,
    currentTitle: '',
    error: ''
  }
  try {
    for (const comic of adminComics.value) {
      if (backfill.value.cancelRequested) break
      const urls = comic.imageUrls || []
      if (!urls.length) continue
      backfill.value.currentTitle = comic.title || '(untitled)'
      const nextUrls = [...urls]
      let changed = false
      for (let i = 0; i < urls.length; i++) {
        if (backfill.value.cancelRequested) break
        const url = urls[i]
        try {
          const newUrl = await resizeRemoteImageInPlace(url, comic.id, i)
          if (newUrl && newUrl !== url) {
            nextUrls[i] = newUrl
            changed = true
            backfill.value.resized++
          } else if (newUrl === null) {
            backfill.value.skipped++
          }
        } catch (err) {
          console.error(`Backfill failed for comic ${comic.id} page ${i + 1}:`, err)
          backfill.value.failed++
        } finally {
          backfill.value.processed++
        }
      }
      if (changed) {
        const updates = { imageUrls: nextUrls }
        if (nextUrls[0] && nextUrls[0] !== comic.coverUrl) {
          updates.coverUrl = nextUrls[0]
        }
        try {
          await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
          comic.imageUrls = nextUrls
          if (updates.coverUrl) comic.coverUrl = updates.coverUrl
        } catch (err) {
          console.error('Backfill: failed to update Firestore for', comic.id, err)
          backfill.value.error = `Could not save updates for "${comic.title}". Previous comics may still be partially updated.`
        }
      }
    }
    backfill.value.done = true
  } catch (err) {
    backfill.value.error = err.message || 'Backfill failed'
  } finally {
    backfill.value.running = false
    backfill.value.currentTitle = ''
  }
}

/**
 * Downloads `url` as a blob, resizes via prepareComicPageUpload, and re-uploads
 * to a fresh path. Returns:
 *   - the new download URL if the image was resized and the new copy is at
 *     least BACKFILL_MIN_SHRINK_RATIO smaller than the original;
 *   - the original URL (string) if no resize was needed because the file is
 *     already small or didn't shrink enough — caller treats this as "skipped";
 *   - throws on hard failures (network/CORS).
 *
 * Old files in Storage are intentionally left in place so we never have a
 * window where Firestore points at a deleted object. They can be cleared via
 * a separate cleanup if storage cost becomes an issue.
 */
async function resizeRemoteImageInPlace(url, comicId, pageIndex) {
  const res = await fetch(url, { mode: 'cors' })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  const origBlob = await res.blob()
  if (origBlob.size <= BACKFILL_SKIP_THRESHOLD_BYTES) {
    return null
  }
  // Wrap as a File so resizeImage's existing path (which expects a File-like
  // with .name) keeps working.
  const guessedName = (decodeURIComponent(url).split('/').pop() || `page_${pageIndex + 1}`).split('?')[0]
  const fileLike = new File([origBlob], guessedName, { type: origBlob.type || 'image/jpeg' })
  const prepared = await prepareComicPageUpload(fileLike)
  // If the canvas couldn't resize (HEIC etc.), prepared.blob is the original — bail.
  if (prepared.blob === fileLike) return null
  if (prepared.blob.size > origBlob.size * BACKFILL_MIN_SHRINK_RATIO) {
    return null
  }
  const newPath = `comics/${comicId}/resized_${Date.now()}_p${pageIndex + 1}_${prepared.fileName}`
  const sRef = storageRef(storage, newPath)
  await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
  return await getDownloadURL(sRef)
}

async function splitExistingPage(comic, index) {
  const url = comic.imageUrls?.[index]
  if (!url) return
  openCropper({
    source: url,
    mode: 'multi',
    filename: `page_${index + 1}.jpg`,
    title: `Split page ${index + 1} of "${comic.title}" into multiple pages`,
    onSave: async (out) => {
      if (!out?.length) return
      editingPageBusy.value = { comicId: comic.id, index, kind: 'split' }
      try {
        const newUrls = []
        for (let i = 0; i < out.length; i++) {
          const prepared = await prepareComicPageUpload(out[i])
          const path = `comics/${comic.id}/split_${Date.now()}_p${index + 1}_${i + 1}_${prepared.fileName}`
          const sRef = storageRef(storage, path)
          await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
          newUrls.push(await getDownloadURL(sRef))
        }
        const nextUrls = [...comic.imageUrls]
        nextUrls.splice(index, 1, ...newUrls)

        const nextTexts = [...(comic.pageTexts || comic.imageUrls.map(() => ''))]
        const oldText = nextTexts[index] || ''
        nextTexts.splice(index, 1, oldText, ...Array(newUrls.length - 1).fill(''))

        const updates = { imageUrls: nextUrls, pageTexts: nextTexts }
        // If the split happened at the cover position, repoint cover + thumb.
        if (index === 0 && newUrls[0]) {
          updates.coverUrl = newUrls[0]
          try {
            const thumbBlob = await resizeImage(out[0])
            const thumbPath = `comics/${comic.id}/thumb_cover_${Date.now()}.jpg`
            const thumbRef = storageRef(storage, thumbPath)
            await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
            updates.thumbnailUrl = await getDownloadURL(thumbRef)
          } catch (err) {
            console.error('Thumbnail regenerate failed:', err)
          }
        }
        await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
        comic.imageUrls = nextUrls
        comic.pageTexts = nextTexts
        if (updates.coverUrl) comic.coverUrl = updates.coverUrl
        if (updates.thumbnailUrl) comic.thumbnailUrl = updates.thumbnailUrl
      } catch (err) {
        console.error('Split save failed:', err)
        alert('Could not save split: ' + (err.message || err))
      } finally {
        editingPageBusy.value = { comicId: null, index: null, kind: null }
      }
    }
  })
}

// ----- Delete a single already-uploaded page (saves immediately) -----
async function deleteExistingPage(comic, index) {
  if (!comic.imageUrls?.length) return
  if (!confirm(`Delete page ${index + 1} of "${comic.title}"? This cannot be undone.`)) return
  editingPageBusy.value = { comicId: comic.id, index, kind: 'delete' }
  try {
    const nextUrls = [...comic.imageUrls]
    nextUrls.splice(index, 1)

    const nextTexts = comic.pageTexts ? [...comic.pageTexts] : comic.imageUrls.map(() => '')
    while (nextTexts.length < comic.imageUrls.length) nextTexts.push('')
    nextTexts.splice(index, 1)

    const updates = { imageUrls: nextUrls, pageTexts: nextTexts }

    // If we removed the cover (page 1), repoint cover + regenerate its thumbnail.
    if (index === 0) {
      updates.coverUrl = nextUrls[0] || null
      updates.thumbnailUrl = null
      if (nextUrls[0]) {
        try {
          const res = await fetch(nextUrls[0], { mode: 'cors' })
          const blob = await res.blob()
          const fileLike = new File([blob], 'cover.jpg', { type: blob.type || 'image/jpeg' })
          const thumbBlob = await resizeImage(fileLike)
          const thumbPath = `comics/${comic.id}/thumb_cover_${Date.now()}.jpg`
          const thumbRef = storageRef(storage, thumbPath)
          await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
          updates.thumbnailUrl = await getDownloadURL(thumbRef)
        } catch (err) {
          console.error('Thumbnail regenerate failed:', err)
          updates.thumbnailUrl = nextUrls[0]
        }
      }
    }

    await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
    comic.imageUrls = nextUrls
    comic.pageTexts = nextTexts
    if ('coverUrl' in updates) comic.coverUrl = updates.coverUrl
    if ('thumbnailUrl' in updates) comic.thumbnailUrl = updates.thumbnailUrl
    // Keep the open edit form's captions aligned with the removed page.
    if (editingId.value === comic.id) {
      const t = [...(editForm.value.pageTexts || [])]
      t.splice(index, 1)
      editForm.value.pageTexts = t
    }
  } catch (err) {
    console.error('Delete page failed:', err)
    alert('Could not delete page: ' + (err.message || err))
  } finally {
    editingPageBusy.value = { comicId: null, index: null, kind: null }
  }
}

// ----- Delete every page of a comic (saves immediately) -----
async function deleteAllPages(comic) {
  if (!comic.imageUrls?.length) return
  if (!confirm(`Delete ALL ${comic.imageUrls.length} pages from "${comic.title}"? This cannot be undone.`)) return
  editingPageBusy.value = { comicId: comic.id, index: null, kind: 'delete-all' }
  try {
    const updates = { imageUrls: [], pageTexts: [], coverUrl: null, thumbnailUrl: null }
    await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
    comic.imageUrls = []
    comic.pageTexts = []
    comic.coverUrl = null
    comic.thumbnailUrl = null
    if (editingId.value === comic.id) {
      editForm.value.pageTexts = []
    }
  } catch (err) {
    console.error('Delete all pages failed:', err)
    alert('Could not delete pages: ' + (err.message || err))
  } finally {
    editingPageBusy.value = { comicId: null, index: null, kind: null }
  }
}

// ----- Reorder an already-uploaded page (saves immediately) -----
async function moveExistingPage(comic, index, delta) {
  if (!comic.imageUrls?.length) return
  const target = index + delta
  if (target < 0 || target >= comic.imageUrls.length) return
  editingPageBusy.value = { comicId: comic.id, index, kind: delta < 0 ? 'up' : 'down' }
  try {
    const nextUrls = [...comic.imageUrls]
    ;[nextUrls[index], nextUrls[target]] = [nextUrls[target], nextUrls[index]]

    // Prefer any unsaved caption edits from the open form as the source order.
    const editingThis = editingId.value === comic.id && Array.isArray(editForm.value.pageTexts)
    const nextTexts = editingThis
      ? [...editForm.value.pageTexts]
      : (comic.pageTexts ? [...comic.pageTexts] : comic.imageUrls.map(() => ''))
    while (nextTexts.length < comic.imageUrls.length) nextTexts.push('')
    ;[nextTexts[index], nextTexts[target]] = [nextTexts[target], nextTexts[index]]

    const updates = { imageUrls: nextUrls, pageTexts: nextTexts }

    // If the first page changed, repoint cover + regenerate its thumbnail.
    if (index === 0 || target === 0) {
      updates.coverUrl = nextUrls[0] || null
      updates.thumbnailUrl = null
      if (nextUrls[0]) {
        try {
          const res = await fetch(nextUrls[0], { mode: 'cors' })
          const blob = await res.blob()
          const fileLike = new File([blob], 'cover.jpg', { type: blob.type || 'image/jpeg' })
          const thumbBlob = await resizeImage(fileLike)
          const thumbPath = `comics/${comic.id}/thumb_cover_${Date.now()}.jpg`
          const thumbRef = storageRef(storage, thumbPath)
          await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
          updates.thumbnailUrl = await getDownloadURL(thumbRef)
        } catch (err) {
          console.error('Thumbnail regenerate failed:', err)
          updates.thumbnailUrl = nextUrls[0]
        }
      }
    }

    await updateDoc(firestoreDoc(db, 'comics', comic.id), updates)
    comic.imageUrls = nextUrls
    comic.pageTexts = nextTexts
    if ('coverUrl' in updates) comic.coverUrl = updates.coverUrl
    if ('thumbnailUrl' in updates) comic.thumbnailUrl = updates.thumbnailUrl
    if (editingThis) editForm.value.pageTexts = [...nextTexts]
  } catch (err) {
    console.error('Reorder failed:', err)
    alert('Could not reorder pages: ' + (err.message || err))
  } finally {
    editingPageBusy.value = { comicId: null, index: null, kind: null }
  }
}

async function uploadComic() {
  if (!form.value.title.trim()) return
  uploading.value = true
  uploadError.value = ''
  uploadSuccess.value = ''

  try {
    const scheduledFor = scheduledTimestampFromForm(form.value.publishWhen, form.value.scheduledFor)
    const slug = slugify(form.value.title)
    const comicId = `comic_${Date.now()}`
    const imageUrls = []

    // Upload cover (or first page) as cover
    const coverFile = form.value.coverFile || form.value.pageFiles[0]
    const filesToUpload = coverFile
      ? [coverFile, ...form.value.pageFiles.filter((f) => f !== coverFile)]
      : form.value.pageFiles

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i]
      const prepared = await prepareComicPageUpload(file)
      const path = `comics/${comicId}/${prepared.fileName}`
      const ref = storageRef(storage, path)
      await uploadBytes(ref, prepared.blob, { contentType: prepared.contentType })
      const url = await getDownloadURL(ref)
      imageUrls.push(url)
    }

    const coverUrl = imageUrls[0] || null

    let thumbnailUrl = null
    if (coverFile) {
      try {
        const thumbBlob = await resizeImage(coverFile)
        const thumbPath = `comics/${comicId}/thumb_cover.jpg`
        const thumbRef = storageRef(storage, thumbPath)
        await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
        thumbnailUrl = await getDownloadURL(thumbRef)
      } catch (err) {
        console.error('Thumbnail generation failed, using full image:', err)
      }
    }

    const pt = (form.value.pageTexts || []).map(t => (t || '').trim())
    const hasSeparateCover = coverFile && coverFile !== form.value.pageFiles[0]
    const pageTexts = hasSeparateCover ? ['', ...pt] : pt
    const pageTextsFinal = pageTexts.length === imageUrls.length ? pageTexts : imageUrls.map(() => '')

    await addDoc(collection(db, 'comics'), {
      title: form.value.title.trim(),
      description: form.value.description.trim() || null,
      slug,
      coverUrl,
      thumbnailUrl,
      imageUrls,
      pageTexts: pageTextsFinal,
      scheduledFor,
      createdAt: serverTimestamp()
    })

    uploadSuccess.value = scheduledFor
      ? `Comic scheduled for ${formatDateTime(scheduledFor)}.`
      : 'Comic uploaded!'
    form.value = emptyComicForm()
    loadAdminComics()
    setTimeout(() => { showUpload.value = false; uploadSuccess.value = '' }, 1500)
  } catch (err) {
    console.error('Upload error:', err)
    uploadError.value = err.message || 'Upload failed'
  } finally {
    uploading.value = false
  }
}

async function saveSiteText() {
  savingSiteText.value = true
  siteTextSuccess.value = ''
  siteTextError.value = ''
  try {
    if (heroImageFile.value) {
      await uploadHeroImageFile(heroImageFile.value)
    }
    const payload = buildSiteSettingsPayload()
    if (payload.heroImagePlacement !== 'none' && !payload.heroImageUrl) {
      siteTextError.value = 'Upload a hero image or set placement to "No image".'
      return
    }
    await saveSiteSettings(payload)
    siteForm.value.heroImageUrl = payload.heroImageUrl
    heroImagePreview.value = payload.heroImageUrl || ''
    siteTextSuccess.value = 'Site text saved!'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save site text error:', err)
    siteTextError.value = 'Save failed: ' + (err.message || err)
  } finally {
    savingSiteText.value = false
  }
}

async function onHeroImageChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  e.target.value = ''
  heroImagePreview.value = URL.createObjectURL(file)
  try {
    await uploadHeroImageFile(file)
    siteTextSuccess.value = 'Hero image uploaded!'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Hero image upload error:', err)
    siteTextError.value = 'Hero image upload failed: ' + (err.message || err)
  }
}

async function onDriveHeroImage(files) {
  const file = files?.[0]
  if (!file) return
  heroImagePreview.value = URL.createObjectURL(file)
  try {
    await uploadHeroImageFile(file)
    siteTextSuccess.value = 'Hero image uploaded!'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Hero image upload error:', err)
    siteTextError.value = 'Hero image upload failed: ' + (err.message || err)
  }
}

async function removeHeroImage() {
  siteTextError.value = ''
  siteForm.value.heroImageUrl = ''
  heroImagePreview.value = ''
  heroImageFile.value = null
  try {
    await saveSiteSettings({ ...buildSiteSettingsPayload(), heroImageUrl: '' })
    siteTextSuccess.value = 'Hero image removed.'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Remove hero image error:', err)
    siteTextError.value = 'Remove failed: ' + (err.message || err)
  }
}

async function loadAdminList() {
  try {
    const snap = await getDocs(collection(db, 'admins'))
    adminEmails.value = snap.docs.map(d => d.id)
  } catch (err) {
    console.error('Error loading admins:', err)
  }
}

async function addAdmin() {
  const email = newAdminEmail.value.trim().toLowerCase()
  if (!email) return
  try {
    await setDoc(firestoreDoc(db, 'admins', email), { addedAt: serverTimestamp() })
    newAdminEmail.value = ''
    loadAdminList()
  } catch (err) {
    console.error('Add admin error:', err)
    alert('Failed to add admin: ' + err.message)
  }
}

async function removeAdmin(email) {
  if (email === user.value?.email) {
    if (!confirm('Remove yourself as admin? You will lose access!')) return
  } else {
    if (!confirm(`Remove ${email} as admin?`)) return
  }
  try {
    await deleteDoc(firestoreDoc(db, 'admins', email))
    loadAdminList()
    if (email === user.value?.email) {
      isAdmin.value = false
    }
  } catch (err) {
    console.error('Remove admin error:', err)
    alert('Failed to remove: ' + err.message)
  }
}

async function loadEmailConfig() {
  try {
    const snap = await getDoc(firestoreDoc(db, 'siteSettings', 'email'))
    if (snap.exists()) {
      const d = snap.data()
      emailConfig.value.senderEmail = d.senderEmail || ''
      emailConfig.value.senderAppPassword = d.senderAppPassword || ''
    }
  } catch (err) {
    console.error('Error loading email config:', err)
  }
}

async function loadDigestCopy() {
  try {
    const snap = await getDoc(firestoreDoc(db, 'siteSettings', 'digest'))
    const d = snap.exists() ? snap.data() : {}
    digestForm.value = {
      subjectOne: d.subjectOne || DIGEST_COPY_DEFAULTS.subjectOne,
      subjectMany: d.subjectMany || DIGEST_COPY_DEFAULTS.subjectMany,
      intro: d.intro || DIGEST_COPY_DEFAULTS.intro,
      extraMessage: d.extraMessage || '',
      clearExtraAfterSend: d.clearExtraAfterSend === true
    }
  } catch (err) {
    console.error('Error loading digest copy:', err)
    digestForm.value = { ...DIGEST_COPY_DEFAULTS }
  }
}

async function saveDigestCopy() {
  savingDigestCopy.value = true
  digestCopySuccess.value = ''
  digestCopyError.value = ''
  try {
    await setDoc(firestoreDoc(db, 'siteSettings', 'digest'), {
      subjectOne: digestForm.value.subjectOne.trim() || DIGEST_COPY_DEFAULTS.subjectOne,
      subjectMany: digestForm.value.subjectMany.trim() || DIGEST_COPY_DEFAULTS.subjectMany,
      intro: digestForm.value.intro.trim() || DIGEST_COPY_DEFAULTS.intro,
      extraMessage: digestForm.value.extraMessage.trim(),
      clearExtraAfterSend: !!digestForm.value.clearExtraAfterSend
    }, { merge: true })
    digestCopySuccess.value = 'Email wording saved!'
    setTimeout(() => (digestCopySuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save digest copy error:', err)
    digestCopyError.value = 'Failed to save: ' + err.message
  } finally {
    savingDigestCopy.value = false
  }
}

async function saveEmailConfig() {
  savingEmailConfig.value = true
  emailConfigSuccess.value = ''
  try {
    await setDoc(firestoreDoc(db, 'siteSettings', 'email'), {
      senderEmail: emailConfig.value.senderEmail.trim(),
      senderAppPassword: emailConfig.value.senderAppPassword.trim()
    })
    emailConfigSuccess.value = 'Email settings saved!'
    setTimeout(() => (emailConfigSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save email config error:', err)
    alert('Failed to save: ' + err.message)
  } finally {
    savingEmailConfig.value = false
  }
}

async function sendNewsletter() {
  if (!newsletter.value.subject.trim() || !newsletter.value.message.trim()) return
  if (!confirm('Send this email to ALL subscribers?')) return
  sendingNewsletter.value = true
  newsletterResult.value = ''
  try {
    const token = await user.value.getIdToken()
    const response = await fetch(
      'https://us-central1-prehistoric-sock-squirrel.cloudfunctions.net/sendNewsletter',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subject: newsletter.value.subject.trim(),
          message: newsletter.value.message.trim()
        })
      }
    )
    const data = await response.json()
    if (!response.ok) {
      newsletterResult.value = `Error: ${data.error || 'Failed to send'}`
    } else {
      newsletterResult.value = `Sent to ${data.sent} subscriber${data.sent !== 1 ? 's' : ''}${data.failed ? ` (${data.failed} failed)` : ''}`
      newsletter.value = { subject: '', message: '' }
    }
  } catch (err) {
    console.error('Newsletter error:', err)
    newsletterResult.value = `Error: ${err.message}`
  } finally {
    sendingNewsletter.value = false
  }
}

async function sendDigestNow() {
  if (!confirm('Send the weekly digest now to opted-in subscribers?')) return
  sendingDigest.value = true
  digestResult.value = ''
  try {
    const token = await user.value.getIdToken()
    const response = await fetch(
      'https://us-central1-prehistoric-sock-squirrel.cloudfunctions.net/sendDailyDigestNow',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      }
    )
    const data = await response.json()
    if (!response.ok) {
      digestResult.value = `Error: ${data.error || 'Failed to send digest'}`
    } else if (data.skipped) {
      digestResult.value = data.reason === 'No new content'
        ? 'Nothing new to send since the last digest.'
        : (data.reason || 'Digest skipped.')
    } else {
      digestResult.value = `Sent ${data.itemCount} new item${data.itemCount !== 1 ? 's' : ''} to ${data.sent} subscriber${data.sent !== 1 ? 's' : ''}${data.failed ? ` (${data.failed} failed)` : ''}`
      await loadDigestCopy()
    }
  } catch (err) {
    console.error('Digest error:', err)
    digestResult.value = `Error: ${err.message}`
  } finally {
    sendingDigest.value = false
  }
}

function editFormPageCount(comic) {
  if (editForm.value.pageFiles.length > 0) return editForm.value.pageFiles.length
  return comic?.imageUrls?.length || 0
}

function startEdit(comic) {
  editingId.value = comic.id
  const texts = comic.pageTexts || comic.imageUrls?.map(() => '') || []
  const scheduled = isScheduledInFuture(comic.scheduledFor)
  editForm.value = {
    title: comic.title || '',
    description: comic.description || '',
    coverFile: null,
    pageFiles: [],
    pageTexts: [...texts],
    publishWhen: scheduled ? 'later' : 'now',
    scheduledFor: scheduled ? formatDatetimeForInput(comic.scheduledFor) : ''
  }
}

function cancelEdit() {
  editingId.value = null
}

function onEditCoverChange(e) {
  editForm.value.coverFile = e.target.files?.[0] || null
}

function onEditPagesChange(e) {
  const files = e.target.files ? Array.from(e.target.files) : []
  editForm.value.pageFiles = files
  editForm.value.pageTexts = Array(files.length).fill('')
}

async function saveEdit(comicId) {
  saving.value = true
  try {
    const scheduledFor = scheduledTimestampFromForm(editForm.value.publishWhen, editForm.value.scheduledFor)
    const updates = {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim() || null,
      slug: slugify(editForm.value.title),
      scheduledFor
    }

    const comic = adminComics.value.find((c) => c.id === comicId)
    const hasNewCover = !!editForm.value.coverFile
    const hasNewPages = editForm.value.pageFiles.length > 0

    if (hasNewCover || hasNewPages) {
      // Upload into this comic's own folder and APPEND to whatever it already
      // has, rather than replacing the whole set.
      const storageId = comicId
      const existingUrls = comic?.imageUrls ? [...comic.imageUrls] : []
      const existingTexts = comic?.pageTexts ? [...comic.pageTexts] : existingUrls.map(() => '')
      while (existingTexts.length < existingUrls.length) existingTexts.push('')

      const nextUrls = [...existingUrls]
      const nextTexts = [...existingTexts]

      // Append any new pages to the end.
      if (hasNewPages) {
        const newTexts = (editForm.value.pageTexts || []).map(t => (t || '').trim())
        for (let i = 0; i < editForm.value.pageFiles.length; i++) {
          const file = editForm.value.pageFiles[i]
          const prepared = await prepareComicPageUpload(file)
          const path = `comics/${storageId}/added_${Date.now()}_p${i + 1}_${prepared.fileName}`
          const sRef = storageRef(storage, path)
          await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
          const url = await getDownloadURL(sRef)
          nextUrls.push(url)
          nextTexts.push(newTexts[i] || '')
        }
      }

      // Replace the cover in place (or seed it if there were no pages yet).
      if (hasNewCover) {
        const prepared = await prepareComicPageUpload(editForm.value.coverFile)
        const path = `comics/${storageId}/cover_${Date.now()}_${prepared.fileName}`
        const sRef = storageRef(storage, path)
        await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
        const coverUrl = await getDownloadURL(sRef)
        if (nextUrls.length === 0) {
          nextUrls.push(coverUrl)
          nextTexts.push('')
        } else {
          nextUrls[0] = coverUrl
        }
        updates.coverUrl = coverUrl
        try {
          const thumbBlob = await resizeImage(editForm.value.coverFile)
          const thumbPath = `comics/${storageId}/thumb_cover_${Date.now()}.jpg`
          const thumbRef = storageRef(storage, thumbPath)
          await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
          updates.thumbnailUrl = await getDownloadURL(thumbRef)
        } catch (err) {
          console.error('Thumbnail generation failed:', err)
        }
      }

      updates.imageUrls = nextUrls
      updates.pageTexts = nextTexts
      if (!updates.coverUrl && nextUrls[0]) updates.coverUrl = nextUrls[0]
    } else {
      const urls = comic?.imageUrls || []
      const pt = (editForm.value.pageTexts || []).map(t => (t || '').trim())
      updates.pageTexts = urls.length > 0 ? pt.slice(0, urls.length).concat(Array(Math.max(0, urls.length - pt.length)).fill('')) : []
    }

    await updateDoc(firestoreDoc(db, 'comics', comicId), updates)
    editingId.value = null
    loadAdminComics()
  } catch (err) {
    console.error('Edit error:', err)
    alert('Failed to save: ' + err.message)
  } finally {
    saving.value = false
  }
}

async function deleteComic(comic) {
  if (!confirm(`Move "${comic.title}" to trash?`)) return
  try {
    await updateDoc(firestoreDoc(db, 'comics', comic.id), { deletedAt: serverTimestamp() })
    loadAdminComics()
  } catch (err) {
    console.error('Delete error:', err)
    alert('Failed to delete: ' + err.message)
  }
}

async function loadAdminComics() {
  adminComicsLoading.value = true
  try {
    const q = query(
      collection(db, 'comics'),
      orderBy('createdAt', 'desc')
    )
    const snapshot = await getDocs(q)
    adminComics.value = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter(c => !c.deletedAt)
  } catch (err) {
    console.error('Error loading comics:', err)
  } finally {
    adminComicsLoading.value = false
  }
}

async function loadSubscriberCount() {
  try {
    const snap = await getCountFromServer(collection(db, 'subscribers'))
    subscriberCount.value = snap.data().count
  } catch (err) {
    console.error('Error loading subscriber count:', err)
  }
}

async function openSubscribers() {
  showSubscribers.value = true
  subscribersLoading.value = true
  try {
    const q = query(collection(db, 'subscribers'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    subscribers.value = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    subscriberCount.value = subscribers.value.length
  } catch (err) {
    console.error('Error loading subscribers:', err)
  } finally {
    subscribersLoading.value = false
  }
}

function formatDate(timestamp) {
  if (!timestamp?.toDate) return ''
  return timestamp.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatDateTime(timestamp) {
  if (!timestamp) return ''
  const d = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
}

function formatDatetimeForInput(timestamp) {
  if (!timestamp) return ''
  const d = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

async function removeSubscriber(sub) {
  if (!confirm(`Remove ${sub.email} from subscribers?`)) return
  try {
    await deleteDoc(firestoreDoc(db, 'subscribers', sub.id))
    subscribers.value = subscribers.value.filter(s => s.id !== sub.id)
    subscriberCount.value = subscribers.value.length
  } catch (err) {
    console.error('Remove subscriber error:', err)
    alert('Failed to remove: ' + err.message)
  }
}

// ----- Comment moderation -----
async function openComments() {
  commentsLoading.value = true
  commentsCursor.value = null
  commentsHasMore.value = false
  try {
    const { rows, lastDoc, full } = await fetchCommentPage(null)
    await Promise.all([
      attachAuthorEmails(rows),
      attachParentTitles(rows),
      loadBlocked()
    ])
    modComments.value = rows
    commentsCursor.value = lastDoc
    commentsHasMore.value = full
  } catch (err) {
    console.error('Error loading comments:', err)
    alert('Could not load comments: ' + (err.message || err) + '\n\nIf this mentions an index, click the link in the console to create it.')
  } finally {
    commentsLoading.value = false
  }
}

async function loadMoreComments() {
  if (!commentsCursor.value || commentsLoadingMore.value) return
  commentsLoadingMore.value = true
  try {
    const { rows, lastDoc, full } = await fetchCommentPage(commentsCursor.value)
    await Promise.all([
      attachAuthorEmails(rows),
      attachParentTitles(rows)
    ])
    modComments.value = [...modComments.value, ...rows]
    commentsCursor.value = lastDoc
    commentsHasMore.value = full
  } catch (err) {
    console.error('Error loading more comments:', err)
    alert('Could not load more comments: ' + (err.message || err))
  } finally {
    commentsLoadingMore.value = false
  }
}

// Fetches one page of comments (newest first) across all posts/comics.
async function fetchCommentPage(cursor) {
  const constraints = [orderBy('createdAt', 'desc'), limit(COMMENT_PAGE_SIZE)]
  if (cursor) constraints.splice(1, 0, startAfter(cursor))
  const snap = await getDocs(query(collectionGroup(db, 'comments'), ...constraints))
  const rows = snap.docs.map(d => {
    const data = d.data()
    // ref path: <parentCollection>/<parentId>/comments/<commentId>
    const parentDocRef = d.ref.parent.parent
    const parentCollection = parentDocRef?.parent?.id || ''
    const parentId = parentDocRef?.id || ''
    return {
      path: d.ref.path,
      commentId: d.id,
      parentCollection,
      parentId,
      parentType: parentCollection === 'posts' ? 'blog post' : (parentCollection === 'comics' ? 'comic' : parentCollection),
      authorUid: data.authorUid || '',
      authorName: data.authorName || '',
      authorEmail: '',
      text: data.text || '',
      status: data.status || 'visible',
      createdAt: data.createdAt || null
    }
  })
  return {
    rows,
    lastDoc: snap.docs.length ? snap.docs[snap.docs.length - 1] : null,
    full: snap.docs.length === COMMENT_PAGE_SIZE
  }
}

async function attachAuthorEmails(rows) {
  const uids = [...new Set(rows.map(r => r.authorUid).filter(Boolean))]
  const emailByUid = {}
  // Fetch each author record; ignore individual failures.
  await Promise.all(uids.map(async (uid) => {
    try {
      const snap = await getDoc(firestoreDoc(db, 'commentAuthors', uid))
      if (snap.exists()) emailByUid[uid] = snap.data().email || ''
    } catch { /* ignore */ }
  }))
  rows.forEach(r => { r.authorEmail = emailByUid[r.authorUid] || '' })
}

async function attachParentTitles(rows) {
  // Phase 1: fetch each unique parent doc exactly once (and wait for all of
  // them) so every comment on the same post/comic gets the resolved title —
  // not just the first one processed.
  const parents = {}
  rows.forEach(r => {
    if (r.parentCollection && r.parentId) {
      parents[`${r.parentCollection}/${r.parentId}`] = { collection: r.parentCollection, id: r.parentId }
    }
  })

  const meta = {}
  await Promise.all(Object.entries(parents).map(async ([key, p]) => {
    try {
      const snap = await getDoc(firestoreDoc(db, p.collection, p.id))
      if (snap.exists()) {
        const pd = snap.data()
        meta[key] = { title: pd.title || '', slug: pd.slug || p.id }
      }
    } catch { /* ignore */ }
  }))

  // Phase 2: map the resolved title/slug onto every comment.
  rows.forEach(r => {
    const info = meta[`${r.parentCollection}/${r.parentId}`] || {}
    r.parentTitle = info.title || ''
    const slug = info.slug || r.parentId
    const base = r.parentCollection === 'posts' ? '/blog/' : '/comics/'
    r.parentLink = (r.parentCollection === 'posts' || r.parentCollection === 'comics')
      ? `${base}${slug}`
      : ''
  })
}

async function setCommentStatus(c, status) {
  try {
    await updateDoc(firestoreDoc(db, c.path), { status })
    c.status = status
  } catch (err) {
    console.error('Update comment status failed:', err)
    alert('Could not update comment: ' + (err.message || err))
  }
}

async function deleteModComment(c) {
  if (!confirm('Permanently delete this comment?')) return
  try {
    await deleteDoc(firestoreDoc(db, c.path))
    modComments.value = modComments.value.filter(x => x.path !== c.path)
  } catch (err) {
    console.error('Delete comment failed:', err)
    alert('Could not delete comment: ' + (err.message || err))
  }
}

// Blocks a commenter by BOTH their account (uid) and their email at once, so a
// single click fully blocks them. Existing comments stay until deleted.
async function blockCommenter(c) {
  const label = c.authorName || 'this person'
  if (!c.authorUid && !c.authorEmail) {
    alert('No account or email on this comment to block.')
    return
  }
  if (!confirm(`Block ${label} from commenting? Their existing comments stay until you delete them.`)) return
  try {
    const ops = []
    if (c.authorUid) {
      ops.push(setDoc(firestoreDoc(db, 'blockedUsers', c.authorUid), {
        name: c.authorName || '',
        email: c.authorEmail || '',
        blockedAt: serverTimestamp()
      }))
    }
    if (c.authorEmail) {
      ops.push(setDoc(firestoreDoc(db, 'blockedEmails', c.authorEmail.toLowerCase()), {
        name: c.authorName || '',
        blockedAt: serverTimestamp()
      }))
    }
    await Promise.all(ops)
    await loadBlocked()
    alert(`${label} is blocked and can no longer post new comments.`)
  } catch (err) {
    console.error('Block failed:', err)
    alert('Could not block: ' + (err.message || err))
  }
}

async function loadBlocked() {
  try {
    const [usersSnap, emailsSnap, domainsSnap] = await Promise.all([
      getDocs(collection(db, 'blockedUsers')),
      getDocs(collection(db, 'blockedEmails')),
      getDocs(collection(db, 'blockedDomains'))
    ])
    blockedUsers.value = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    blockedEmails.value = emailsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    blockedDomains.value = domainsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (err) {
    console.error('Error loading block lists:', err)
  }
}

// Fully unblocks a person: removes both their account (uid) and email blocks.
async function unblockPerson(u) {
  if (!confirm(`Unblock ${u.name || u.email || 'this person'}?`)) return
  try {
    const ops = [deleteDoc(firestoreDoc(db, 'blockedUsers', u.id))]
    if (u.email) {
      ops.push(deleteDoc(firestoreDoc(db, 'blockedEmails', u.email.toLowerCase())).catch(() => {}))
    }
    await Promise.all(ops)
    await loadBlocked()
  } catch (err) {
    console.error('Unblock failed:', err)
    alert('Could not unblock: ' + (err.message || err))
  }
}

async function blockValue(raw) {
  const value = (raw || '').trim().toLowerCase()
  if (!value) return
  const isEmail = value.includes('@')
  const collectionName = isEmail ? 'blockedEmails' : 'blockedDomains'
  const label = isEmail ? 'email' : 'domain'
  if (!confirm(`Block ${label} "${value}" from commenting?`)) return
  try {
    await setDoc(firestoreDoc(db, collectionName, value), {
      blockedAt: serverTimestamp()
    })
    blockInput.value = ''
    await loadBlocked()
  } catch (err) {
    console.error('Block failed:', err)
    alert('Could not block: ' + (err.message || err))
  }
}

async function unblock(collectionName, id) {
  if (!confirm(`Unblock "${id}"?`)) return
  try {
    await deleteDoc(firestoreDoc(db, collectionName, id))
    await loadBlocked()
  } catch (err) {
    console.error('Unblock failed:', err)
    alert('Could not unblock: ' + (err.message || err))
  }
}

async function openShop() {
  showShop.value = true
  shopLoading.value = true
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    shopProducts.value = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => !p.deletedAt)
  } catch (err) {
    console.error('Error loading products:', err)
  } finally {
    shopLoading.value = false
  }
}

function onProductImageChange(e) {
  productForm.value.imageFile = e.target.files[0] || null
}

async function saveProduct() {
  savingProduct.value = true
  productSuccess.value = ''
  try {
    const data = {
      title: productForm.value.title,
      description: productForm.value.description,
      price: parseFloat(productForm.value.price),
      buyUrl: productForm.value.buyUrl
    }

    let docRef
    if (editingProductId.value) {
      docRef = firestoreDoc(db, 'products', editingProductId.value)
    } else {
      data.createdAt = serverTimestamp()
      docRef = firestoreDoc(collection(db, 'products'))
    }

    if (productForm.value.imageFile) {
      const file = productForm.value.imageFile
      const imgRef = storageRef(storage, `products/${docRef.id}/image`)
      await uploadBytes(imgRef, file)
      data.imageUrl = await getDownloadURL(imgRef)

      const thumbBlob = await resizeImage(file, 400, 0.7)
      const thumbRef = storageRef(storage, `products/${docRef.id}/thumbnail`)
      await uploadBytes(thumbRef, thumbBlob)
      data.thumbnailUrl = await getDownloadURL(thumbRef)
    }

    if (editingProductId.value) {
      await updateDoc(docRef, data)
      productSuccess.value = 'Product updated!'
    } else {
      await setDoc(docRef, data)
      productSuccess.value = 'Product added!'
    }

    cancelProductEdit()
    await openShop()
  } catch (err) {
    console.error('Save product error:', err)
    alert('Failed to save: ' + err.message)
  } finally {
    savingProduct.value = false
  }
}

function startProductEdit(p) {
  editingProductId.value = p.id
  productForm.value = {
    title: p.title,
    description: p.description || '',
    price: p.price,
    buyUrl: p.buyUrl || '',
    imageFile: null
  }
}

function cancelProductEdit() {
  editingProductId.value = null
  productForm.value = { title: '', description: '', price: '', buyUrl: '', imageFile: null }
  productSuccess.value = ''
}

async function deleteProduct(p) {
  if (!confirm(`Move "${p.title}" to trash?`)) return
  try {
    await updateDoc(firestoreDoc(db, 'products', p.id), { deletedAt: serverTimestamp() })
    shopProducts.value = shopProducts.value.filter(x => x.id !== p.id)
  } catch (err) {
    console.error('Delete product error:', err)
    alert('Failed to move to trash: ' + err.message)
  }
}

async function loadBlogPosts() {
  blogLoading.value = true
  try {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    blogPosts.value = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => !p.deletedAt)
  } catch (err) {
    console.error('Error loading blog posts:', err)
  } finally {
    blogLoading.value = false
  }
}

async function openBlog() {
  showBlog.value = true
  blogEditing.value = false
  blogEditingId.value = null
  await loadBlogPosts()
}

function closeBlog() {
  showBlog.value = false
  blogEditing.value = false
  blogEditingId.value = null
}

function startNewBlogPost() {
  router.push({ path: '/admin', query: { section: 'blog', edit: 'new' } })
}

function startBlogEdit(post) {
  router.push({ path: '/admin', query: { section: 'blog', edit: post.id } })
}

function cancelBlogEdit() {
  exitBlogFullscreen()
  router.push({ path: '/admin', query: { section: 'blog' } })
}

function onBlogCoverChange(e) {
  const file = e.target.files[0]
  if (file) {
    blogForm.value.coverFile = file
    blogForm.value.coverPreview = URL.createObjectURL(file)
  }
}

function generateSlug(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

async function saveBlogPost() {
  savingBlog.value = true
  blogError.value = ''
  blogSuccess.value = ''
  try {
    const slug = generateSlug(blogForm.value.title)
    let coverUrl = blogForm.value.coverPreview || ''

    if (blogForm.value.coverFile) {
      const id = blogEditingId.value || `post_${Date.now()}`
      const sRef = storageRef(storage, `blog/${id}/cover`)
      const resized = await resizeImage(blogForm.value.coverFile, 1024, 0.8)
      await uploadBytes(sRef, resized)
      coverUrl = await getDownloadURL(sRef)
    }

    const tags = blogForm.value.tagsStr
      ? blogForm.value.tagsStr.split(',').map(t => t.trim()).filter(Boolean)
      : []
    const status = blogForm.value.status || 'published'
    const scheduledFor = status === 'published'
      ? scheduledTimestampFromForm(blogForm.value.publishWhen, blogForm.value.scheduledFor)
      : null

    const data = {
      title: blogForm.value.title,
      excerpt: blogForm.value.excerpt,
      content: blogForm.value.content,
      slug,
      coverUrl,
      tags,
      status,
      scheduledFor: scheduledFor || null,
      updatedAt: serverTimestamp()
    }

    const goingLiveNow = status === 'published' && !scheduledFor
    let existingPublishedAt = null
    if (blogEditingId.value) {
      const existingSnap = await getDoc(firestoreDoc(db, 'posts', blogEditingId.value))
      existingPublishedAt = existingSnap.exists() ? existingSnap.data().publishedAt : null
    }
    if (goingLiveNow && !existingPublishedAt) {
      data.publishedAt = serverTimestamp()
    }

    if (blogEditingId.value) {
      await updateDoc(firestoreDoc(db, 'posts', blogEditingId.value), data)
      blogSuccess.value = scheduledFor
        ? `Post scheduled for ${formatDateTime(scheduledFor)}.`
        : (status === 'draft' ? 'Draft saved!' : 'Post updated!')
    } else {
      data.createdAt = serverTimestamp()
      await addDoc(collection(db, 'posts'), data)
      blogSuccess.value = scheduledFor
        ? `Post scheduled for ${formatDateTime(scheduledFor)}.`
        : (status === 'draft' ? 'Draft saved!' : 'Post published!')
    }

    setTimeout(() => {
      exitBlogFullscreen()
      router.replace({ path: '/admin', query: { section: 'blog' } })
    }, 1000)
  } catch (err) {
    blogError.value = 'Save failed: ' + err.message
    console.error('Save blog post error:', err)
  } finally {
    savingBlog.value = false
  }
}

async function deleteBlogPost(post) {
  if (!confirm(`Move "${post.title}" to trash?`)) return
  try {
    await updateDoc(firestoreDoc(db, 'posts', post.id), { deletedAt: serverTimestamp() })
    blogPosts.value = blogPosts.value.filter(x => x.id !== post.id)
  } catch (err) {
    console.error('Delete blog post error:', err)
    alert('Failed to move to trash: ' + err.message)
  }
}

async function openTrash() {
  showTrash.value = true
  trashLoading.value = true
  trashItems.value = []
  try {
    const [comicsSnap, postsSnap, productsSnap] = await Promise.all([
      getDocs(query(collection(db, 'comics'), orderBy('createdAt', 'desc'))),
      getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'))),
      getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc')))
    ])
    const items = []
    comicsSnap.docs.forEach(d => {
      const data = d.data()
      if (data.deletedAt) items.push({ id: d.id, collection: 'comics', type: 'Comic', title: data.title, deletedAt: data.deletedAt, data })
    })
    postsSnap.docs.forEach(d => {
      const data = d.data()
      if (data.deletedAt) items.push({ id: d.id, collection: 'posts', type: 'Blog Post', title: data.title, deletedAt: data.deletedAt, data })
    })
    productsSnap.docs.forEach(d => {
      const data = d.data()
      if (data.deletedAt) items.push({ id: d.id, collection: 'products', type: 'Product', title: data.title, deletedAt: data.deletedAt, data })
    })
    items.sort((a, b) => {
      const ta = a.deletedAt?.toDate?.() ?? new Date(0)
      const tb = b.deletedAt?.toDate?.() ?? new Date(0)
      return tb - ta
    })
    trashItems.value = items
  } catch (err) {
    console.error('Error loading trash:', err)
  } finally {
    trashLoading.value = false
  }
}

function trashAge(item) {
  if (!item.deletedAt?.toDate) return ''
  const deleted = item.deletedAt.toDate()
  const days = Math.floor((Date.now() - deleted.getTime()) / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return '1 day ago'
  return `${days} days ago`
}

async function restoreItem(item) {
  try {
    await updateDoc(firestoreDoc(db, item.collection, item.id), { deletedAt: null })
    trashItems.value = trashItems.value.filter(t => !(t.id === item.id && t.collection === item.collection))
    loadAdminComics()
  } catch (err) {
    console.error('Restore error:', err)
    alert('Failed to restore: ' + err.message)
  }
}

async function permanentlyDelete(item) {
  if (!confirm(`Permanently delete "${item.title}"? This cannot be undone.`)) return
  try {
    await deleteDoc(firestoreDoc(db, item.collection, item.id))
    if (item.collection === 'comics') {
      try {
        const id = item.data.slug || item.id
        const folder = storageRef(storage, `comics/`)
        const list = await listAll(folder)
        for (const prefix of list.prefixes) {
          if (prefix.name.startsWith('comic_')) {
            const files = await listAll(prefix)
            await Promise.all(files.items.map(f => deleteObject(f)))
          }
        }
      } catch (e) { console.warn('Could not clean up comic storage:', e) }
    } else if (item.collection === 'posts') {
      try {
        const folder = storageRef(storage, `blog/${item.id}`)
        const list = await listAll(folder)
        await Promise.all(list.items.map(f => deleteObject(f)))
      } catch (e) { console.warn('Could not clean up blog storage:', e) }
    } else if (item.collection === 'products') {
      try {
        const folder = storageRef(storage, `products/${item.id}`)
        const list = await listAll(folder)
        await Promise.all(list.items.map(f => deleteObject(f)))
      } catch (e) { console.warn('Could not clean up product storage:', e) }
    }
    trashItems.value = trashItems.value.filter(t => !(t.id === item.id && t.collection === item.collection))
  } catch (err) {
    console.error('Permanent delete error:', err)
    alert('Failed to delete: ' + err.message)
  }
}
</script>

<style scoped>
.admin-page {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
}

.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.auth-section {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 2rem;
}

.auth-section h2 {
  margin: 0 0 1.5rem;
  font-size: 1.2rem;
  text-align: center;
}

.google-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 1.05rem;
  background: #fff;
  color: #444;
  border: 2px solid #ddd;
  border-radius: 8px;
  cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s;
}

.google-btn:hover:not(:disabled) {
  border-color: #4285F4;
  box-shadow: 0 2px 8px rgba(66, 133, 244, 0.25);
}

.google-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.google-icon {
  flex-shrink: 0;
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding: 0.75rem 0;
  border-bottom: 2px solid var(--color-border);
}

.logout-btn {
  padding: 0.4rem 0.8rem;
  font-size: 0.9rem;
  font-family: var(--font-body);
  background: transparent;
  border: 2px solid var(--color-accent);
  color: var(--color-accent);
  border-radius: 6px;
  cursor: pointer;
}

.admin-dashboard {
  margin-bottom: 2rem;
}

.toolbar-groups {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  margin-bottom: 1rem;
}

.toolbar-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toolbar-label {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
}

.comics-section {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.comics-section h2 {
  margin: 0 0 1.25rem;
  font-size: 1.3rem;
}

.comic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}

.comic-card {
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.comic-card:hover {
  border-color: var(--color-accent);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.comic-card--editing {
  grid-column: 1 / -1;
  padding: 1rem;
}

.comic-card-body {
  display: flex;
  gap: 1rem;
  padding: 1rem;
}

.comic-card-thumb {
  width: 80px;
  min-width: 80px;
  height: 60px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--color-border);
}

.comic-card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.5rem;
}

.comic-card-title {
  font-size: 1rem;
  font-weight: 700;
  margin: 0;
  line-height: 1.3;
}

.comic-schedule-hint {
  margin: 0;
  font-size: 0.8rem;
}

.publish-when {
  margin: 0.75rem 0 1rem;
  padding: 0;
  border: none;
  min-width: 0;
  grid-column: 1 / -1;
}

.publish-when-heading {
  display: block;
  font-weight: 700;
  margin-bottom: 0.4rem;
  padding: 0;
}

.publish-when-option {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.4rem;
  font-weight: 400;
  cursor: pointer;
  width: max-content;
  max-width: 100%;
}

.publish-when-datetime {
  display: block;
  margin-top: 0.35rem;
  font-weight: 400;
}

.publish-when-datetime input {
  display: block;
  width: 100%;
  max-width: 22rem;
  margin-top: 0.25rem;
}

.comic-card-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.action-link {
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
  font-size: 0.9rem;
}

.action-link:hover {
  text-decoration: underline;
}

.action-btn {
  padding: 0.3rem 0.6rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  border: 2px solid;
  border-radius: 5px;
  cursor: pointer;
  background: transparent;
}

.edit-btn {
  color: #2980b9;
  border-color: #2980b9;
}

.edit-btn:hover {
  background: #2980b9;
  color: #fff;
}

.delete-btn {
  color: #c0392b;
  border-color: #c0392b;
}

.delete-btn:hover {
  background: #c0392b;
  color: #fff;
}

.save-btn {
  color: #27ae60;
  border-color: #27ae60;
}

.save-btn:hover:not(:disabled) {
  background: #27ae60;
  color: #fff;
}

.cancel-btn {
  color: #7f8c8d;
  border-color: #7f8c8d;
}

.cancel-btn:hover {
  background: #7f8c8d;
  color: #fff;
}

.edit-form {
  width: 100%;
  padding: 0.75rem;
  background: var(--color-bg);
  border-radius: 6px;
}

.edit-form label {
  display: block;
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
}

.edit-form input[type='text'],
.edit-form input[type='datetime-local'],
.edit-form textarea {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.4rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 5px;
}

.edit-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.toolbar-btn {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.95rem;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.toolbar-btn:hover {
  border-color: var(--color-accent);
}

.toolbar-btn.send-btn {
  background: #c0392b;
  color: #fff;
  border-color: #c0392b;
}

.toolbar-btn.send-btn:hover {
  background: #e74c3c;
}

.btn-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.3rem;
  height: 1.3rem;
  padding: 0 0.35rem;
  margin-left: 0.4rem;
  font-size: 0.75rem;
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border-radius: 10px;
  vertical-align: middle;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.dialog {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  padding: 1.75rem;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
}
.dialog.dialog-wide {
  max-width: 900px;
  max-height: 90vh;
  overflow-y: auto;
}
.dialog.dialog-xl {
  max-width: 1000px;
  padding: 2rem;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.dialog-header h2 {
  margin: 0;
  font-size: 1.2rem;
}

.dialog-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--color-accent);
  padding: 0 0.25rem;
  line-height: 1;
}

.dialog-form label {
  display: block;
  margin-bottom: 1rem;
}

.dialog-form input,
.dialog-form textarea {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.5rem 0.75rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.dialog-form button {
  padding: 0.6rem 1.2rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 0.5rem;
}

.dialog-form .send-newsletter-btn {
  background: #c0392b;
}

.dialog-form .send-newsletter-btn:hover:not(:disabled) {
  background: #e74c3c;
}

.dialog-form button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.upload-row {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.blog-meta-details .upload-row input[type="file"] {
  flex: 1 1 100%;
  min-width: 0;
  max-width: 100%;
}

.upload-row label {
  flex: 1;
  min-width: 0;
  margin-bottom: 0;
}

.page-texts-section {
  margin: 1rem 0;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.04);
  border-radius: 6px;
  border: 1px solid var(--color-border);
}

.page-texts-label {
  display: block;
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--color-accent);
  margin-bottom: 0.75rem;
}

.page-texts-actions {
  display: flex;
  justify-content: flex-end;
  margin: 0.5rem 0 0.25rem;
}

.page-text-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.page-text-num {
  min-width: 4.5rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-accent);
}

.page-text-input {
  flex: 1;
  padding: 0.4rem 0.6rem;
  font-family: var(--font-body);
  font-size: 0.9rem;
  border: 2px solid var(--color-border);
  border-radius: 4px;
}

.comment-status-badge {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.05rem 0.45rem;
  font-size: 0.7rem;
  font-weight: 700;
  border-radius: 999px;
  vertical-align: middle;
}

.badge-visible {
  background: #dcfce7;
  color: #15803d;
}

.badge-hidden {
  background: #fee2e2;
  color: #b91c1c;
}

.block-manager {
  margin-bottom: 1.5rem;
  padding: 1rem;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-paper);
}

.block-input-row {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.block-input-row input {
  flex: 1;
  min-width: 220px;
  padding: 0.5rem 0.7rem;
  font-family: var(--font-body);
  font-size: 0.95rem;
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.comment-toolbar {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 0.5rem;
}

.comment-filter-tabs {
  display: flex;
  gap: 0.25rem;
}

.filter-tab {
  padding: 0.4rem 0.85rem;
  font-family: var(--font-body);
  font-size: 0.85rem;
  font-weight: 700;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 999px;
  cursor: pointer;
}

.filter-tab.active {
  background: var(--color-accent);
  color: var(--color-paper);
  border-color: var(--color-accent);
}

.comment-search {
  flex: 1;
  min-width: 200px;
  padding: 0.5rem 0.7rem;
  font-family: var(--font-body);
  font-size: 0.95rem;
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.pdf-upload-label {
  font-size: 0.95rem;
}

.pdf-progress {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-accent);
  white-space: nowrap;
}

.comics-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.comics-section-header h2 {
  margin: 0;
}

.pending-page-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  margin-bottom: 0.5rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.pending-page-row:last-child {
  margin-bottom: 0;
}

.pending-page-thumb {
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid var(--color-border);
  background: #fafafa;
  flex-shrink: 0;
}

.pending-page-label {
  font-weight: 700;
  font-size: 0.85rem;
  color: var(--color-accent);
  white-space: nowrap;
  max-width: 12rem;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pending-page-row .page-text-input {
  flex: 1;
  min-width: 8rem;
}

.pending-page-row .action-btn {
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .pending-page-row {
    flex-wrap: wrap;
  }
  .pending-page-label {
    max-width: none;
  }
  .pending-page-row .page-text-input {
    flex-basis: 100%;
    order: 5;
  }
}

.hint {
  font-size: 0.9rem;
  color: var(--color-accent);
  margin: 0 0 1rem;
}

.digest-box {
  margin-top: 2rem;
  padding: 1.25rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 8px;
}

.digest-box h3 {
  margin: 0 0 0.5rem;
  font-size: 1.05rem;
}

.digest-box p {
  margin: 0 0 0.75rem;
  font-size: 0.9rem;
  color: var(--color-accent);
}

.text-link {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  color: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.digest-preview {
  margin: 0 0 1.5rem;
  padding: 1.25rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 8px;
}

.digest-preview h3 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.digest-preview-subject {
  margin: 0 0 0.4rem;
  font-size: 0.9rem;
}

.digest-preview-subject span {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.digest-preview-card {
  margin-top: 1rem;
  padding: 1.25rem;
  background: #fff8ee;
  border: 3px solid #d4a574;
  border-radius: 8px;
}

.digest-preview-sitename {
  font-family: var(--font-display);
  font-size: 1.2rem;
  margin: 0 0 0.75rem;
}

.digest-preview-extra {
  white-space: pre-wrap;
}

.digest-preview-heading {
  font-weight: 700;
  margin: 1rem 0 0.25rem;
}

.digest-preview-item {
  margin: 0;
  color: #8b4513;
  font-weight: 700;
  text-decoration: underline;
}

.digest-preview-foot {
  margin: 1.25rem 0 0;
  padding-top: 0.75rem;
  border-top: 2px dashed #d4a574;
  font-size: 0.8rem;
  color: var(--color-accent);
}

.dialog-form .digest-once-check {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  font-weight: 400;
  cursor: pointer;
}

.dialog-form .digest-once-check input {
  display: inline-block;
  width: auto;
  margin: 0.2rem 0 0;
  padding: 0;
  flex-shrink: 0;
  border: none;
}

.hint a {
  color: var(--color-accent);
}

.hero-image-admin {
  margin-bottom: 1rem;
}

.hero-image-preview-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}

.hero-image-preview-thumb {
  max-width: 240px;
  max-height: 120px;
  object-fit: contain;
  border-radius: 8px;
  border: 2px solid var(--color-border);
  background: var(--color-paper);
}

.error {
  color: #c0392b;
  margin-top: 0.5rem;
}

.success {
  color: #27ae60;
  margin-top: 0.5rem;
}

.loading {
  color: var(--color-accent);
}

.admin-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1rem;
}

.admin-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--color-border);
}

.add-admin-form {
  display: flex;
  gap: 0.5rem;
}

.add-admin-form input {
  flex: 1;
  padding: 0.4rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.add-admin-form button {
  padding: 0.4rem 0.8rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.blog-editor form.blog-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem 1.5rem;
  align-items: start;
}

.blog-editor--fullscreen {
  position: fixed;
  inset: 0;
  z-index: 9000;
  display: flex;
  flex-direction: column;
  background: var(--color-bg);
}

.blog-editor-fs-bar {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.75rem 1.25rem;
  border-bottom: 2px solid var(--color-border);
  background: var(--color-paper);
  flex-shrink: 0;
}

.blog-editor-fs-title {
  flex: 1;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 700;
  min-width: 0;
}

.blog-editor-fs-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.blog-form--fullscreen {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  margin: 1rem 1.25rem 1.25rem;
}

.blog-editor form.blog-form.blog-form--fullscreen:has(.blog-meta-details[open]) {
  grid-auto-flow: column;
  grid-template-columns: minmax(280px, 380px) 1fr;
}

.blog-editor form.blog-form.blog-form--fullscreen:has(.blog-meta-details:not([open])) {
  grid-auto-flow: column;
  grid-template-columns: max-content 1fr;
}

.blog-form--fullscreen .blog-field--content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  
}

.blog-meta-details {
  border: 2px solid var(--color-border);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  background: var(--color-paper);
}

.blog-meta-details summary {
  cursor: pointer;
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--color-accent);
  padding: 0.25rem 0;
}
.blog-form--fullscreen .blog-meta-details {
  max-width: 380px;
  min-width: 0;
  overflow-x: hidden;
}

.blog-form--fullscreen .blog-meta-details:not([open]) {
  max-width: 10px;
  width: max-content;
}

.blog-meta-details:not([open]) summary {
  white-space: nowrap;
}
.blog-meta-details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem 1rem;
  margin-top: 0.75rem;
}

.blog-meta-details-grid .blog-field--full {
  grid-column: 1 / -1;
}

.blog-form--fullscreen .blog-meta-details-grid {
  grid-template-columns: 1fr;
}

.blog-meta-details-grid .blog-field {
  min-width: 0;
}

.blog-fs-enter-btn,
.blog-fs-enter-btn-secondary {
  margin-left: auto;
}

.blog-fs-enter-btn-secondary {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
}

.blog-fs-enter-btn-secondary:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.blog-form-actions--fs {
  flex-shrink: 0;
  padding-top: 0.25rem;
}

.blog-editor .blog-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.blog-editor .blog-field--full {
  grid-column: 1 / -1;
}

.blog-editor .blog-field--half {
  grid-column: span 1;
}

.blog-editor .blog-label {
  font-weight: 700;
  font-size: 0.95rem;
}

.blog-editor .blog-field input:not([type='radio']):not([type='file']),
.blog-editor .blog-field select {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding: 0.5rem 0.75rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.blog-editor .blog-field--content {
  margin-top: 0.25rem;
}

.blog-editor .blog-form-actions {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

@media (max-width: 600px) {
  .blog-editor form.blog-form {
    grid-template-columns: 1fr;
  }
  .blog-editor .blog-field--half {
    grid-column: 1 / -1;
  }
}

.label-hint {
  font-weight: 400;
  font-size: 0.85rem;
  color: var(--color-accent);
}

.blog-cover-preview {
  width: 100%;
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  border: 2px solid var(--color-border);
  margin-top: 0.5rem;
}

.blog-toolbar {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.blog-toolbar button {
  padding: 0.3rem 0.7rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 4px;
  cursor: pointer;
}

.blog-toolbar button:hover {
  background: var(--color-border);
  color: var(--color-paper);
}

.blog-textarea {
  width: 100%;
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.95rem;
  line-height: 1.5;
  padding: 1rem;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  resize: vertical;
  min-height: 280px;
}

.blog-preview-toggle {
  margin-top: 0.25rem;
}

.blog-preview {
  margin-top: 0.5rem;
  padding: 1rem;
  border: 2px dashed var(--color-border);
  border-radius: 6px;
  background: var(--color-paper);
  font-size: 1rem;
  line-height: 1.7;
}

.blog-preview img {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  margin: 0.5rem 0;
}

.blog-status-badge {
  display: inline-block;
  padding: 0.15rem 0.5rem;
  font-size: 0.7rem;
  font-weight: 700;
  border-radius: 4px;
  margin-left: 0.5rem;
}

.blog-status-badge.draft {
  background: #f0f0f0;
  color: #666;
}

.blog-status-badge.scheduled {
  background: #fff3cd;
  color: #856404;
}

.trash-type-badge {
  display: inline-block;
  padding: 0.15rem 0.5rem;
  font-size: 0.7rem;
  font-weight: 700;
  border-radius: 4px;
  margin-right: 0.5rem;
  background: #f0f0f0;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

/* ----- Vertical-menu admin shell ----- */
.admin-layout {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
}

.admin-sidebar {
  position: sticky;
  top: 1rem;
  flex: 0 0 220px;
  width: 220px;
  align-self: flex-start;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.sidebar-brand {
  display: flex;
  flex-direction: column;
  padding-bottom: 0.75rem;
  border-bottom: 2px solid var(--color-border);
}

.sidebar-brand-text {
  font-family: var(--font-display);
  font-size: 1.3rem;
  letter-spacing: 1px;
  line-height: 1.1;
}

.sidebar-brand-sub {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.sidebar-group-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
  margin: 0.75rem 0 0.15rem;
}

.sidebar-link {
  display: flex;
  align-items: center;
  text-align: left;
  width: 100%;
  padding: 0.5rem 0.6rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--color-ink);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.sidebar-link:hover {
  background: var(--color-bg);
}

.sidebar-link.active {
  background: var(--color-accent);
  color: var(--color-paper);
}

.sidebar-link.active .btn-badge {
  background: var(--color-paper);
  color: var(--color-accent);
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 0.75rem;
  border-top: 2px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.sidebar-user {
  font-size: 0.8rem;
  color: var(--color-accent);
  word-break: break-all;
}

.admin-content {
  flex: 1;
  min-width: 0;
}

.admin-panel {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  padding: 1.5rem;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 2px solid var(--color-border);
}

.panel-header h2 {
  margin: 0;
  font-size: 1.4rem;
}

.panel-header-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  flex: 1;
}

.panel-header-row h2 {
  flex: 1;
  margin: 0;
  min-width: 0;
}

.back-to-list-btn {
  padding: 0;
  border: none;
  background: none;
  font-family: var(--font-body);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--color-accent);
  cursor: pointer;
}

.back-to-list-btn:hover {
  text-decoration: underline;
}

.panel-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.dash-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 1rem;
}

.dash-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: flex-start;
  padding: 1.25rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  font-family: var(--font-body);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.dash-card:hover {
  border-color: var(--color-accent);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.dash-card-num {
  font-family: var(--font-display);
  font-size: 2rem;
  line-height: 1;
}

.dash-card-label {
  font-weight: 700;
  color: var(--color-accent);
}

/* comics-section already has card chrome; avoid double margin as a panel */
.admin-panel.comics-section {
  margin-bottom: 0;
}

/* ----- Theme panel ----- */
.theme-section {
  margin-bottom: 1.5rem;
}

.theme-section-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
  margin-bottom: 0.6rem;
}

.theme-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.theme-preset {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.theme-preset:hover {
  border-color: var(--color-accent);
}

.theme-preset-swatches {
  display: inline-flex;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.theme-preset-swatches span {
  width: 14px;
  height: 18px;
}

.theme-preset--custom {
  padding-right: 0.4rem;
}

.theme-preset-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-left: 0.15rem;
  font-size: 1.1rem;
  line-height: 1;
  color: #c0392b;
  border-radius: 50%;
}

.theme-preset-del:hover {
  background: #c0392b;
  color: #fff;
}

.theme-save-preset {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.75rem;
  flex-wrap: wrap;
}

.theme-save-preset input {
  flex: 1;
  min-width: 160px;
  padding: 0.45rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.theme-colors {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 0.75rem;
}

.theme-color {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.9rem;
}

.theme-color input[type='color'] {
  width: 44px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: none;
  cursor: pointer;
}

.theme-fonts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.75rem;
}

.theme-size {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.theme-size input[type='range'] {
  flex: 1;
  max-width: 360px;
}

.theme-size-val {
  font-weight: 700;
  min-width: 3rem;
}

.theme-font {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-weight: 700;
  font-size: 0.9rem;
}

.theme-font select {
  padding: 0.5rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-paper);
}

.theme-preview {
  padding: 1.5rem;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
}

.theme-preview-title {
  font-family: var(--font-display);
  font-size: 1.8rem;
  letter-spacing: 1px;
  margin: 0 0 0.5rem;
  color: var(--color-ink);
}

.theme-preview-body {
  font-family: var(--font-body);
  margin: 0 0 1rem;
  color: var(--color-ink);
}

.theme-preview-btns {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.theme-preview-accent {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 6px;
  cursor: default;
}

.theme-preview-chip {
  padding: 0.4rem 0.8rem;
  font-weight: 700;
  font-size: 0.85rem;
  color: var(--color-accent);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

/* Home layout editing now lives in components/admin/HomeLayoutEditor.vue */

@media (max-width: 768px) {
  .admin-layout {
    flex-direction: column;
  }
  .admin-sidebar {
    position: static;
    width: 100%;
    flex-basis: auto;
  }
  .sidebar-nav {
    flex-direction: row;
    flex-wrap: wrap;
  }
  .sidebar-group-label {
    flex-basis: 100%;
    margin: 0.5rem 0 0;
  }
}
</style>

<style>
/* Unscoped so these beat .blog-editor .blog-field input { width: 100% }. */
.blog-form .publish-when {
  grid-column: 1 / -1;
  display: block;
}
.publish-when-option {
  display: flex !important;
  flex-direction: row !important;
  align-items: center;
  gap: 0.45rem;
  width: max-content;
  max-width: 100%;
}
.publish-when-option input[type='radio'] {
  -webkit-appearance: radio;
  appearance: radio;
  display: inline-block !important;
  width: 1.1em !important;
  height: 1.1em !important;
  max-width: 1.1em !important;
  margin: 0 !important;
  padding: 0 !important;
  flex: 0 0 auto;
  border: none !important;
  background: none;
  box-shadow: none;
  accent-color: var(--color-accent);
}
</style>
