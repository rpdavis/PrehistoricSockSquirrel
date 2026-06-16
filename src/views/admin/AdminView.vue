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
          <button class="sidebar-link" :class="{ active: activeSection === 'blog' }" @click="selectSection('blog')">Blog Posts</button>
          <button class="sidebar-link" :class="{ active: activeSection === 'shop' }" @click="selectSection('shop')">Shop</button>

          <span class="sidebar-group-label">Audience</span>
          <button class="sidebar-link" :class="{ active: activeSection === 'subscribers' }" @click="selectSection('subscribers')">Subscribers<span v-if="subscriberCount" class="btn-badge">{{ subscriberCount }}</span></button>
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
            <label>Empty comics message <input v-model="siteForm.emptyComicsMessage" type="text" /></label>
            <label>Subscribe intro <textarea v-model="siteForm.subscribeIntro" rows="2"></textarea></label>
            <label>Subscribe success message <input v-model="siteForm.subscribeSuccessMessage" type="text" /></label>
            <label>Footer text (use {year} for current year) <input v-model="siteForm.footerText" type="text" /></label>

            <HomeLayoutEditor v-model="homeSections" />

            <button type="submit" :disabled="savingSiteText">{{ savingSiteText ? 'Saving...' : 'Save Changes' }}</button>
            <p v-if="siteTextSuccess" class="success">{{ siteTextSuccess }}</p>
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
                <button type="button" class="action-btn" :title="`Crop page ${i + 1}`" @click="cropPendingPage(i)">Crop</button>
                <button type="button" class="action-btn" :title="`Split page ${i + 1} into multiple pages`" @click="splitPendingPage(i)">Split</button>
                <button type="button" class="action-btn delete-btn" :title="`Remove page ${i + 1}`" @click="removePendingPage(i)">×</button>
              </div>
            </div>
            <button type="submit" :disabled="uploading">
              {{ uploading ? 'Uploading...' : 'Upload Comic' }}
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
          <p class="hint">Configure Gmail to send newsletters. Use a <a href="https://myaccount.google.com/apppasswords" target="_blank">Google App Password</a>, not your regular password.</p>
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
          <form class="dialog-form" @submit.prevent="sendNewsletter">
            <label>Subject <input v-model="newsletter.subject" type="text" required placeholder="New comic is here!" /></label>
            <label>Message <textarea v-model="newsletter.message" rows="6" required placeholder="Write your message to subscribers..."></textarea></label>
            <button type="submit" class="send-newsletter-btn" :disabled="sendingNewsletter">{{ sendingNewsletter ? 'Sending...' : 'Send to All Subscribers' }}</button>
            <p v-if="newsletterResult" :class="newsletterResult.startsWith('Error') ? 'error' : 'success'">{{ newsletterResult }}</p>
          </form>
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
          <div v-if="subscribersLoading" class="loading">Loading...</div>
          <div v-else-if="subscribers.length === 0">
            <p style="color: var(--color-accent);">No subscribers yet.</p>
          </div>
          <ul v-else class="admin-list">
            <li v-for="s in subscribers" :key="s.id" class="admin-row">
              <div style="flex: 1; min-width: 0;">
                <span style="font-weight: 700;">{{ s.email }}</span>
                <span v-if="s.createdAt" style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">
                  {{ formatDate(s.createdAt) }}
                </span>
              </div>
              <button class="action-btn delete-btn" @click="removeSubscriber(s)">Remove</button>
            </li>
          </ul>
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
            <h2>{{ blogEditing ? 'Edit Post' : 'Blog Posts' }}</h2>
          </div>

          <!-- Blog editor -->
          <div v-if="blogEditing" class="blog-editor">
            <form class="blog-form" @submit.prevent="saveBlogPost">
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
                  <option value="published">Published now</option>
                </select>
              </label>
              <label v-if="blogForm.status === 'published'" class="blog-field blog-field--full">
                <span class="blog-label">Schedule for later (optional)</span>
                <input v-model="blogForm.scheduledFor" type="datetime-local" />
                <span class="label-hint">Leave empty to publish immediately.</span>
              </label>
              <div class="blog-field blog-field--full">
                <span class="blog-label">Cover image</span>
                <div class="upload-row">
                  <input type="file" accept="image/*" @change="onBlogCoverChange" />
                  <DrivePickerBtn label="Cover from Drive" @picked="onDriveBlogCover" />
                </div>
                <img v-if="blogForm.coverPreview" :src="blogForm.coverPreview" class="blog-cover-preview" />
              </div>
              <div class="blog-field blog-field--full blog-field--content">
                <span class="blog-label">Content <span class="label-hint">— Type normally, press Enter for new lines. Paste or drag pictures to add them.</span></span>
                <BlogEditor v-model="blogForm.content" />
              </div>
              <div class="blog-form-actions">
                <button type="submit" :disabled="savingBlog">{{ savingBlog ? 'Saving...' : 'Save Post' }}</button>
                <button type="button" @click="cancelBlogEdit">Cancel</button>
                <p v-if="blogSuccess" class="success">{{ blogSuccess }}</p>
                <p v-if="blogError" class="error">{{ blogError }}</p>
              </div>
            </form>
          </div>

          <!-- Blog list -->
          <div v-else>
            <button class="toolbar-btn" @click="startNewBlogPost" style="margin-bottom: 1rem;">+ New Post</button>
            <div v-if="blogLoading" class="loading">Loading...</div>
            <ul v-else-if="blogPosts.length" class="admin-list">
              <li v-for="p in blogPosts" :key="p.id" class="admin-row" style="align-items: flex-start;">
                <img v-if="p.coverUrl" :src="p.coverUrl" :alt="p.title" style="width: 50px; height: 40px; object-fit: cover; border-radius: 4px; margin-right: 0.75rem;" />
                <div style="flex: 1; min-width: 0;">
                  <span style="font-weight: 700;">{{ p.title }}</span>
                  <span v-if="p.status === 'draft'" class="blog-status-badge draft">Draft</span>
                  <span v-else-if="p.scheduledFor && new Date(p.scheduledFor?.toDate?.() ?? p.scheduledFor) > new Date()" class="blog-status-badge scheduled">Scheduled</span>
                  <span v-if="p.createdAt" style="color: var(--color-accent); font-size: 0.8rem; margin-left: 0.5rem;">{{ formatDate(p.createdAt) }}</span>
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
                  <h3 class="comic-card-title">{{ c.title }}</h3>
                  <div class="comic-card-actions">
                    <router-link :to="`/comics/${c.slug || c.id}`" class="action-link">View</router-link>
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
                  </div>
                  <p class="hint">Crop/Split saves immediately to this comic. Use "Replace pages" below if you want to upload a fresh set instead.</p>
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
                  <label>Replace pages <input type="file" accept="image/*" multiple @change="onEditPagesChange" /></label>
                  <DrivePickerBtn label="Pages from Drive" multiple @picked="onDriveEditPages" />
                </div>
                <div v-if="editForm.pageFiles.length" class="page-texts-section">
                  <span class="page-texts-label">New pages ({{ editForm.pageFiles.length }}) — will REPLACE all existing pages on Save:</span>
                  <div v-for="(file, i) in editForm.pageFiles" :key="`new-${i}`" class="pending-page-row">
                    <img :src="fileThumbUrl(file)" class="pending-page-thumb" :alt="`Page ${i + 1} preview`" />
                    <span class="pending-page-label">Page {{ i + 1 }} · {{ file.name }}</span>
                    <input
                      v-model="editForm.pageTexts[i]"
                      type="text"
                      :placeholder="`Caption for page ${i + 1}`"
                      class="page-text-input"
                    />
                    <button type="button" class="action-btn" :title="`Crop page ${i + 1}`" @click="cropPendingEditPage(i)">Crop</button>
                    <button type="button" class="action-btn" :title="`Split page ${i + 1}`" @click="splitPendingEditPage(i)">Split</button>
                    <button type="button" class="action-btn delete-btn" :title="`Remove`" @click="removePendingEditPage(i)">×</button>
                  </div>
                </div>
                <div v-else-if="!c.imageUrls?.length" class="page-texts-section">
                  <p class="hint">No pages yet.</p>
                </div>
                <div class="edit-actions">
                  <button type="submit" class="action-btn save-btn" :disabled="saving">{{ saving ? 'Saving...' : 'Save' }}</button>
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
import { ref, onMounted, watch } from 'vue'
import BlogEditor from '@/components/BlogEditor.vue'
import DrivePickerBtn from '@/components/DrivePickerBtn.vue'
import HomeLayoutEditor from '@/components/admin/HomeLayoutEditor.vue'
import { auth, db, storage } from '@/firebase'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import {
  collection,
  query,
  orderBy,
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
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'
import ImageCropperModal from '@/components/ImageCropperModal.vue'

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
const editingId = ref(null)
const saving = ref(false)
const editForm = ref({ title: '', description: '', coverFile: null, pageFiles: [], pageTexts: [] })
const emailConfig = ref({ senderEmail: '', senderAppPassword: '' })
const savingEmailConfig = ref(false)
const emailConfigSuccess = ref('')
const newsletter = ref({ subject: '', message: '' })
const sendingNewsletter = ref(false)
const newsletterResult = ref('')
const showSiteText = ref(false)
const showUpload = ref(false)
const showEmailSettings = ref(false)
const showNewsletter = ref(false)
const showManageAdmins = ref(false)
const showSubscribers = ref(false)
const subscribers = ref([])
const subscribersLoading = ref(false)
const subscriberCount = ref(0)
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
  emptyComicsMessage: '',
  subscribeIntro: '',
  subscribeSuccessMessage: '',
  footerText: ''
})

const form = ref({
  title: '',
  description: '',
  coverFile: null,
  pageFiles: [],
  pageTexts: []
})

onMounted(async () => {
  await loadSiteSettings()
  const { settings } = useSiteSettings()
  const s = settings.value || {}
  siteForm.value = {
    siteName: s.siteName ?? '',
    heroTitle: s.heroTitle ?? '',
    heroSubtitle: s.heroSubtitle ?? '',
    emptyComicsMessage: s.emptyComicsMessage ?? '',
    subscribeIntro: s.subscribeIntro ?? '',
    subscribeSuccessMessage: s.subscribeSuccessMessage ?? '',
    footerText: s.footerText ?? ''
  }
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
      }
    }
  })
})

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

// Sidebar navigation: switch the active panel and lazy-load its data.
function selectSection(name) {
  activeSection.value = name
  if (name === 'blog') openBlog()
  else if (name === 'shop') openShop()
  else if (name === 'subscribers') openSubscribers()
  else if (name === 'trash') openTrash()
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

async function uploadComic() {
  if (!form.value.title.trim()) return
  uploading.value = true
  uploadError.value = ''
  uploadSuccess.value = ''

  try {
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
      createdAt: serverTimestamp()
    })

    uploadSuccess.value = 'Comic uploaded!'
    form.value = { title: '', description: '', coverFile: null, pageFiles: [], pageTexts: [] }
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
  try {
    await saveSiteSettings({ ...siteForm.value, homeSections: homeSections.value })
    siteTextSuccess.value = 'Site text saved!'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save site text error:', err)
  } finally {
    savingSiteText.value = false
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

function editFormPageCount(comic) {
  if (editForm.value.pageFiles.length > 0) return editForm.value.pageFiles.length
  return comic?.imageUrls?.length || 0
}

function startEdit(comic) {
  editingId.value = comic.id
  const texts = comic.pageTexts || comic.imageUrls?.map(() => '') || []
  editForm.value = {
    title: comic.title || '',
    description: comic.description || '',
    coverFile: null,
    pageFiles: [],
    pageTexts: [...texts]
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
    const updates = {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim() || null,
      slug: slugify(editForm.value.title)
    }

    const hasNewCover = editForm.value.coverFile
    const hasNewPages = editForm.value.pageFiles.length > 0

    if (hasNewCover || hasNewPages) {
      const storageId = `comic_${Date.now()}`
      const imageUrls = []

      const coverFile = editForm.value.coverFile || editForm.value.pageFiles[0]
      const filesToUpload = coverFile
        ? [coverFile, ...editForm.value.pageFiles.filter(f => f !== coverFile)]
        : editForm.value.pageFiles

      for (const file of filesToUpload) {
        const prepared = await prepareComicPageUpload(file)
        const path = `comics/${storageId}/${prepared.fileName}`
        const sRef = storageRef(storage, path)
        await uploadBytes(sRef, prepared.blob, { contentType: prepared.contentType })
        const url = await getDownloadURL(sRef)
        imageUrls.push(url)
      }

      if (imageUrls.length > 0) {
        updates.imageUrls = imageUrls
        updates.coverUrl = imageUrls[0]

        const pt = (editForm.value.pageTexts || []).map(t => (t || '').trim())
        const hasSeparateCover = coverFile && coverFile !== editForm.value.pageFiles[0]
        const pageTexts = hasSeparateCover ? ['', ...pt] : pt
        updates.pageTexts = pageTexts.length === imageUrls.length ? pageTexts : imageUrls.map(() => '')

        const thumbSource = editForm.value.coverFile || editForm.value.pageFiles[0]
        if (thumbSource) {
          try {
            const thumbBlob = await resizeImage(thumbSource)
            const thumbPath = `comics/${storageId}/thumb_cover.jpg`
            const thumbRef = storageRef(storage, thumbPath)
            await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
            updates.thumbnailUrl = await getDownloadURL(thumbRef)
          } catch (err) {
            console.error('Thumbnail generation failed:', err)
          }
        }
      }
    } else {
      const comic = adminComics.value.find((c) => c.id === comicId)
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

async function openBlog() {
  showBlog.value = true
  blogEditing.value = false
  blogEditingId.value = null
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

function closeBlog() {
  showBlog.value = false
  blogEditing.value = false
  blogEditingId.value = null
}

function startNewBlogPost() {
  blogEditing.value = true
  blogEditingId.value = null
  blogSuccess.value = ''
  blogError.value = ''
  blogForm.value = { title: '', excerpt: '', content: '', tagsStr: '', status: 'published', scheduledFor: '', coverFile: null, coverPreview: null }
}

function startBlogEdit(post) {
  blogEditing.value = true
  blogEditingId.value = post.id
  blogSuccess.value = ''
  blogError.value = ''
  const tags = post.tags
  blogForm.value = {
    title: post.title || '',
    excerpt: post.excerpt || '',
    content: post.content || '',
    tagsStr: Array.isArray(tags) ? tags.join(', ') : '',
    status: post.status || 'published',
    scheduledFor: post.scheduledFor ? formatDatetimeForInput(post.scheduledFor) : '',
    coverFile: null,
    coverPreview: post.coverUrl || null
  }
}

function cancelBlogEdit() {
  blogEditing.value = false
  blogEditingId.value = null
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
    let scheduledFor = null
    if (status === 'published' && blogForm.value.scheduledFor) {
      const d = new Date(blogForm.value.scheduledFor)
      if (!isNaN(d.getTime())) scheduledFor = Timestamp.fromDate(d)
    }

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

    if (blogEditingId.value) {
      await updateDoc(firestoreDoc(db, 'posts', blogEditingId.value), data)
      blogSuccess.value = 'Post updated!'
    } else {
      data.createdAt = serverTimestamp()
      await addDoc(collection(db, 'posts'), data)
      blogSuccess.value = 'Post published!'
    }

    setTimeout(() => {
      blogEditing.value = false
      blogEditingId.value = null
      openBlog()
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
  gap: 0.75rem;
  margin-bottom: 1rem;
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

.hint a {
  color: var(--color-accent);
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

.blog-editor .blog-field input,
.blog-editor .blog-field select {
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
  max-width: 400px;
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
