const express = require('express');
const path = require('path');
const { readJson, writeJson, nextId } = require('../utils/store');

const router = express.Router();

const newsPath = path.join(__dirname, '..', 'data', 'news.json');
const staffPath = path.join(__dirname, '..', 'data', 'staff.json');
const galleryPath = path.join(__dirname, '..', 'data', 'gallery.json');
const messagesPath = path.join(__dirname, '..', 'data', 'messages.json');

// Pick the field for the current locale, falling back to English
function localize(field, locale) {
  if (!field) return '';
  return field[locale] || field.en || '';
}

// Attach a translated view of a news/staff/gallery item for the current locale
function localizeNewsItem(item, locale) {
  return {
    ...item,
    title: localize(item.title, locale),
    summary: localize(item.summary, locale),
    content: localize(item.content, locale)
  };
}

function localizeStaffItem(item, locale) {
  return {
    ...item,
    position: localize(item.position, locale),
    department: localize(item.department, locale)
  };
}

function localizeGalleryItem(item, locale) {
  return {
    ...item,
    caption: localize(item.caption, locale)
  };
}

function sortByDateDesc(a, b) {
  return new Date(b.date) - new Date(a.date);
}

// --- Language switcher -----------------------------------------------
router.get('/lang/:code', (req, res) => {
  const supported = ['en', 'uz', 'ko'];
  const code = supported.includes(req.params.code) ? req.params.code : 'en';
  res.cookie('lang', code, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: false });

  const back = req.get('Referer');
  res.redirect(back && back.length ? back : '/');
});

// --- Pages -------------------------------------------------------------
router.get('/', (req, res) => {
  const locale = req.getLocale();
  const news = readJson(newsPath)
    .sort(sortByDateDesc)
    .slice(0, 3)
    .map((item) => localizeNewsItem(item, locale));

  res.render('index', {
    title: res.__('nav.home'),
    news
  });
});

router.get('/about', (req, res) => {
  res.render('about', { title: res.__('nav.about') });
});

router.get('/academics', (req, res) => {
  res.render('academics', { title: res.__('nav.academics') });
});

router.get('/admissions', (req, res) => {
  res.render('admissions', { title: res.__('nav.admissions') });
});

router.get('/news', (req, res) => {
  const locale = req.getLocale();
  const news = readJson(newsPath)
    .sort(sortByDateDesc)
    .map((item) => localizeNewsItem(item, locale));

  res.render('news', { title: res.__('nav.news'), news });
});

router.get('/news/:slug', (req, res) => {
  const locale = req.getLocale();
  const item = readJson(newsPath).find((n) => n.slug === req.params.slug);

  if (!item) {
    return res.status(404).render('404', { title: res.__('errors.404_title') });
  }

  res.render('news-detail', {
    title: localize(item.title, locale),
    item: localizeNewsItem(item, locale)
  });
});

router.get('/gallery', (req, res) => {
  const locale = req.getLocale();
  const gallery = readJson(galleryPath).map((item) => localizeGalleryItem(item, locale));
  res.render('gallery', { title: res.__('nav.gallery'), gallery });
});

router.get('/staff', (req, res) => {
  const locale = req.getLocale();
  const staff = readJson(staffPath).map((item) => localizeStaffItem(item, locale));
  res.render('staff', { title: res.__('nav.staff'), staff });
});

router.get('/contact', (req, res) => {
  res.render('contact', {
    title: res.__('nav.contact'),
    success: false,
    error: false,
    values: {}
  });
});

router.post('/contact', (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).render('contact', {
      title: res.__('nav.contact'),
      success: false,
      error: true,
      values: { name, email, phone, subject, message }
    });
  }

  const messages = readJson(messagesPath);
  messages.push({
    id: nextId(messages),
    name,
    email,
    phone: phone || '',
    subject: subject || '',
    message,
    receivedAt: new Date().toISOString(),
    read: false
  });
  writeJson(messagesPath, messages);

  res.render('contact', {
    title: res.__('nav.contact'),
    success: true,
    error: false,
    values: {}
  });
});

module.exports = router;
