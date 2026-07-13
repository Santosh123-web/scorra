const xss = require('xss');

const clean = (value) => {
  if (typeof value === 'string') return xss(value);
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    return Object.keys(value).reduce((acc, key) => {
      acc[key] = clean(value[key]);
      return acc;
    }, {});
  }
  return value;
};

const sanitize = (req, res, next) => {
  ['body', 'query', 'params'].forEach((key) => {
    if (req[key]) req[key] = clean(req[key]);
  });
  next();
};

module.exports = { sanitize };
