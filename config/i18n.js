const path = require('path');
const { I18n } = require('i18n');

const i18n = new I18n({
  locales: ['en', 'uz', 'ko'],
  defaultLocale: 'en',
  cookie: 'lang',
  queryParameter: 'lang',
  directory: path.join(__dirname, '..', 'locales'),
  objectNotation: true,
  autoReload: true,
  updateFiles: false,
  syncFiles: false
});

module.exports = i18n;
