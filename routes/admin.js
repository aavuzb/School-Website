const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const { readJson, writeJson, nextId, slugify, uniqueSlug } = require('../utils/store');
const { requireAuth } = require('../middleware/auth');
const site = require('../config/site');

const router = express.Router();

const newsPath = path.join(__dirname, '..', 'data', 'news.json');
const staffPath = path.join(__dirname, '..', 'data', 'staff.json');
const galleryPath = path.join(__dirname, '..', 'data', 'gallery.json');
const messagesPath = path.join(__dirname, '..', 'data', 'messages.json');
const galleryUploadDir = path.join(__dirname, '..', 'public', 'images', 'gallery');
const newsUploadDir = path.join(__dirname, '..', 'public', 'images', 'news');

// --- Uploads -------------------------------------------------------------
const imageFileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, galleryUploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `gallery-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter
});

const uploadNews = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, newsUploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `news-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFileFilter
});

// --- Small helpers ---------------------------------------------------------
function safeCompare(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function setFlash(req, type, message) {
  req.session.flash = { type, message };
}

function popFlash(req) {
  const flash = req.session.flash;
  delete req.session.flash;
  return flash;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Make flash + admin layout available to every admin view
router.use((req, res, next) => {
  res.locals.layout = 'admin/layout';
  res.locals.flash = popFlash(req);
  res.locals.adminPath = req.path;
  next();
});

// --- Auth ------------------------------------------------------------------
router.get('/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.render('admin/login', { title: 'Admin Login', error: null, layout: false });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const validUser = username && safeCompare(username, process.env.ADMIN_USERNAME || 'admin');
  const validPass = password && safeCompare(password, process.env.ADMIN_PASSWORD || '');

  if (validUser && validPass) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }

  res.status(401).render('admin/login', {
    title: 'Admin Login',
    error: 'Incorrect username or password.',
    layout: false
  });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// Everything below requires a logged-in admin
router.use(requireAuth);

// --- Dashboard ---------------------------------------------------------
router.get('/', (req, res) => {
  const news = readJson(newsPath);
  const staff = readJson(staffPath);
  const gallery = readJson(galleryPath);
  const messages = readJson(messagesPath);

  res.render('admin/dashboard', {
    title: 'Dashboard',
    counts: {
      news: news.length,
      staff: staff.length,
      gallery: gallery.length,
      messages: messages.length,
      unread: messages.filter((m) => !m.read).length
    }
  });
});

// --- News --------------------------------------------------------------
router.get('/news', (req, res) => {
  const news = readJson(newsPath).sort((a, b) => new Date(b.date) - new Date(a.date));
  res.render('admin/news-list', { title: 'News & Events', news });
});

router.get('/news/new', (req, res) => {
  res.render('admin/news-form', {
    title: 'New Article',
    item: { title: {}, summary: {}, content: {}, date: todayISO(), category: 'announcement' },
    isNew: true
  });
});

router.post('/news/new', uploadNews.single('image'), (req, res) => {
  const news = readJson(newsPath);
  const { title, summary, content, date, category, slug } = req.body;

  if (!title || !title.en || !summary || !summary.en || !content || !content.en) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'English title, summary, and content are required.');
    return res.redirect('/admin/news/new');
  }

  const baseSlug = slugify(slug || title.en);
  const item = {
    id: nextId(news),
    slug: uniqueSlug(baseSlug, news),
    date: date || todayISO(),
    category: category || 'announcement',
    image: req.file ? `/images/news/${req.file.filename}` : null,
    title,
    summary,
    content
  };
  news.push(item);
  writeJson(newsPath, news);
  setFlash(req, 'success', 'Article published.');
  res.redirect('/admin/news');
});

router.get('/news/:id/edit', (req, res) => {
  const news = readJson(newsPath);
  const item = news.find((n) => n.id === Number(req.params.id));
  if (!item) {
    setFlash(req, 'error', 'Article not found.');
    return res.redirect('/admin/news');
  }
  res.render('admin/news-form', { title: 'Edit Article', item, isNew: false });
});

router.post('/news/:id/edit', uploadNews.single('image'), (req, res) => {
  const news = readJson(newsPath);
  const item = news.find((n) => n.id === Number(req.params.id));
  if (!item) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'Article not found.');
    return res.redirect('/admin/news');
  }

  const { title, summary, content, date, category, slug } = req.body;
  if (!title || !title.en || !summary || !summary.en || !content || !content.en) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'English title, summary, and content are required.');
    return res.redirect(`/admin/news/${item.id}/edit`);
  }

  item.title = title;
  item.summary = summary;
  item.content = content;
  item.date = date || item.date;
  item.category = category || item.category;
  if (slug && slugify(slug) !== item.slug) {
    item.slug = uniqueSlug(slugify(slug), news, item.id);
  }
  if (req.file) {
    if (item.image) {
      const oldPath = path.join(__dirname, '..', 'public', item.image);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    item.image = `/images/news/${req.file.filename}`;
  }

  writeJson(newsPath, news);
  setFlash(req, 'success', 'Article updated.');
  res.redirect('/admin/news');
});

router.post('/news/:id/delete', (req, res) => {
  const news = readJson(newsPath);
  const item = news.find((n) => n.id === Number(req.params.id));
  if (item && item.image) {
    const imgPath = path.join(__dirname, '..', 'public', item.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }
  const filtered = news.filter((n) => n.id !== Number(req.params.id));
  writeJson(newsPath, filtered);
  setFlash(req, 'success', 'Article deleted.');
  res.redirect('/admin/news');
});

// --- Staff ---------------------------------------------------------------
router.get('/staff', (req, res) => {
  const staff = readJson(staffPath);
  res.render('admin/staff-list', { title: 'Staff', staff });
});

router.get('/staff/new', (req, res) => {
  res.render('admin/staff-form', {
    title: 'New Staff Member',
    item: { name: '', initials: '', position: {}, department: {} },
    isNew: true
  });
});

router.post('/staff/new', (req, res) => {
  const staff = readJson(staffPath);
  const { name, initials, position, department } = req.body;

  if (!name || !position || !position.en || !department || !department.en) {
    setFlash(req, 'error', 'Name, English position, and English department are required.');
    return res.redirect('/admin/staff/new');
  }

  staff.push({
    id: nextId(staff),
    name,
    initials: (initials || name.split(' ').map((w) => w[0]).join('').slice(0, 3)).toUpperCase(),
    position,
    department
  });
  writeJson(staffPath, staff);
  setFlash(req, 'success', 'Staff member added.');
  res.redirect('/admin/staff');
});

router.get('/staff/:id/edit', (req, res) => {
  const staff = readJson(staffPath);
  const item = staff.find((s) => s.id === Number(req.params.id));
  if (!item) {
    setFlash(req, 'error', 'Staff member not found.');
    return res.redirect('/admin/staff');
  }
  res.render('admin/staff-form', { title: 'Edit Staff Member', item, isNew: false });
});

router.post('/staff/:id/edit', (req, res) => {
  const staff = readJson(staffPath);
  const item = staff.find((s) => s.id === Number(req.params.id));
  if (!item) {
    setFlash(req, 'error', 'Staff member not found.');
    return res.redirect('/admin/staff');
  }

  const { name, initials, position, department } = req.body;
  if (!name || !position || !position.en || !department || !department.en) {
    setFlash(req, 'error', 'Name, English position, and English department are required.');
    return res.redirect(`/admin/staff/${item.id}/edit`);
  }

  item.name = name;
  item.initials = (initials || name.split(' ').map((w) => w[0]).join('').slice(0, 3)).toUpperCase();
  item.position = position;
  item.department = department;

  writeJson(staffPath, staff);
  setFlash(req, 'success', 'Staff member updated.');
  res.redirect('/admin/staff');
});

router.post('/staff/:id/delete', (req, res) => {
  const staff = readJson(staffPath);
  const filtered = staff.filter((s) => s.id !== Number(req.params.id));
  writeJson(staffPath, filtered);
  setFlash(req, 'success', 'Staff member deleted.');
  res.redirect('/admin/staff');
});

// --- Gallery ---------------------------------------------------------------
router.get('/gallery', (req, res) => {
  const gallery = readJson(galleryPath);
  res.render('admin/gallery-list', { title: 'Gallery', gallery });
});

router.get('/gallery/new', (req, res) => {
  res.render('admin/gallery-form', {
    title: 'New Photo',
    item: { caption: {} },
    isNew: true
  });
});

router.post('/gallery/new', upload.single('image'), (req, res) => {
  const gallery = readJson(galleryPath);
  const { caption } = req.body;

  if (!caption || !caption.en) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'An English caption is required.');
    return res.redirect('/admin/gallery/new');
  }

  const palette = [
    ['#1b3a5c', '#2c557f'], ['#264a6b', '#3a6690'], ['#b8842b', '#d9a441'],
    ['#10263d', '#2c557f'], ['#2c557f', '#d9a441']
  ];
  const [colorA, colorB] = palette[gallery.length % palette.length];

  gallery.push({
    id: nextId(gallery),
    image: req.file ? `/images/gallery/${req.file.filename}` : null,
    colorA,
    colorB,
    caption
  });
  writeJson(galleryPath, gallery);
  setFlash(req, 'success', 'Photo added.');
  res.redirect('/admin/gallery');
});

router.get('/gallery/:id/edit', (req, res) => {
  const gallery = readJson(galleryPath);
  const item = gallery.find((g) => g.id === Number(req.params.id));
  if (!item) {
    setFlash(req, 'error', 'Photo not found.');
    return res.redirect('/admin/gallery');
  }
  res.render('admin/gallery-form', { title: 'Edit Photo', item, isNew: false });
});

router.post('/gallery/:id/edit', upload.single('image'), (req, res) => {
  const gallery = readJson(galleryPath);
  const item = gallery.find((g) => g.id === Number(req.params.id));
  if (!item) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'Photo not found.');
    return res.redirect('/admin/gallery');
  }

  const { caption } = req.body;
  if (!caption || !caption.en) {
    if (req.file) fs.unlinkSync(req.file.path);
    setFlash(req, 'error', 'An English caption is required.');
    return res.redirect(`/admin/gallery/${item.id}/edit`);
  }

  item.caption = caption;
  if (req.file) {
    if (item.image) {
      const oldPath = path.join(__dirname, '..', 'public', item.image);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    item.image = `/images/gallery/${req.file.filename}`;
  }

  writeJson(galleryPath, gallery);
  setFlash(req, 'success', 'Photo updated.');
  res.redirect('/admin/gallery');
});

router.post('/gallery/:id/delete', (req, res) => {
  const gallery = readJson(galleryPath);
  const item = gallery.find((g) => g.id === Number(req.params.id));
  if (item && item.image) {
    const imgPath = path.join(__dirname, '..', 'public', item.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }
  const filtered = gallery.filter((g) => g.id !== Number(req.params.id));
  writeJson(galleryPath, filtered);
  setFlash(req, 'success', 'Photo deleted.');
  res.redirect('/admin/gallery');
});

// --- Contact messages --------------------------------------------------
router.get('/messages', (req, res) => {
  const messages = readJson(messagesPath).sort(
    (a, b) => new Date(b.receivedAt) - new Date(a.receivedAt)
  );
  res.render('admin/messages-list', { title: 'Contact Messages', messages });
});

router.get('/messages/:id', (req, res) => {
  const messages = readJson(messagesPath);
  const item = messages.find((m) => m.id === Number(req.params.id));
  if (!item) {
    setFlash(req, 'error', 'Message not found.');
    return res.redirect('/admin/messages');
  }
  if (!item.read) {
    item.read = true;
    writeJson(messagesPath, messages);
  }
  res.render('admin/message-detail', { title: 'Message from ' + item.name, item });
});

router.post('/messages/:id/delete', (req, res) => {
  const messages = readJson(messagesPath);
  const filtered = messages.filter((m) => m.id !== Number(req.params.id));
  writeJson(messagesPath, filtered);
  setFlash(req, 'success', 'Message deleted.');
  res.redirect('/admin/messages');
});

// --- Settings ------------------------------------------------------------
router.get('/settings', (req, res) => {
  res.render('admin/settings', { title: 'Site Settings' });
});

router.post('/settings', (req, res) => {
  const { name, email, phone, address, facebook, instagram, youtube, telegram } = req.body;
  site.save({ name, email, phone, address, facebook, instagram, youtube, telegram });
  setFlash(req, 'success', 'Settings saved.');
  res.redirect('/admin/settings');
});

module.exports = router;
