require('dotenv').config();

const express = require('express');
const path = require('path');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');

const i18n = require('./config/i18n');
const site = require('./config/site');
const routes = require('./routes');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

app.use(compression());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000 // 8 hours
  }
}));

app.use(i18n.init);

// Make site info, current locale, and available languages accessible in every view
app.use((req, res, next) => {
  res.locals.site = site;
  res.locals.currentLocale = req.getLocale();
  res.locals.languages = site.languages;
  res.locals.currentPath = req.path;
  res.locals.origin = `${req.protocol}://${req.get('host')}`;
  res.locals.currentUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  res.locals.flash = null;
  next();
});

app.use('/admin', adminRoutes);
app.use('/', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', { title: res.__('errors.404_title') });
});

// Basic error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something went wrong on our end. Please try again later.');
});

app.listen(PORT, () => {
  console.log(`${site.name} website running at http://localhost:${PORT}`);
});
