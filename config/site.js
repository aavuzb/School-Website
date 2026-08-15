// Central place for editable school information.
// Defaults come from .env; the admin panel's Settings page persists changes
// to data/settings.json so edits survive server restarts.

const fs = require('fs');
const path = require('path');

const settingsPath = path.join(__dirname, '..', 'data', 'settings.json');

const defaults = {
  name: process.env.SCHOOL_NAME || 'Sunrise International School',
  email: process.env.SCHOOL_EMAIL || 'info@sunrise-school.example',
  phone: process.env.SCHOOL_PHONE || '+998 90 123 45 67',
  address: process.env.SCHOOL_ADDRESS || '123 Amir Temur Street, Tashkent, Uzbekistan',
  social: {
    facebook: process.env.FACEBOOK_URL || '',
    instagram: process.env.INSTAGRAM_URL || '',
    youtube: process.env.YOUTUBE_URL || '',
    telegram: process.env.TELEGRAM_URL || ''
  }
};

function loadSaved() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    }
  } catch (err) {
    console.error('Could not read data/settings.json, using defaults:', err.message);
  }
  return {};
}

const saved = loadSaved();

const site = {
  name: saved.name || defaults.name,
  email: saved.email || defaults.email,
  phone: saved.phone || defaults.phone,
  address: saved.address || defaults.address,
  social: Object.assign({}, defaults.social, saved.social || {}),
  languages: [
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'uz', label: "O'zbekcha", short: 'UZ' },
    { code: 'ko', label: '한국어', short: 'KO' }
  ]
};

// Called from the admin Settings page. Updates the in-memory object (so
// changes apply immediately, no restart needed) and persists to disk.
site.save = function save(values) {
  site.name = values.name || site.name;
  site.email = values.email || site.email;
  site.phone = values.phone || site.phone;
  site.address = values.address || site.address;
  site.social = {
    facebook: values.facebook || '',
    instagram: values.instagram || '',
    youtube: values.youtube || '',
    telegram: values.telegram || ''
  };

  const toPersist = {
    name: site.name,
    email: site.email,
    phone: site.phone,
    address: site.address,
    social: site.social
  };
  fs.writeFileSync(settingsPath, JSON.stringify(toPersist, null, 2));
};

module.exports = site;
