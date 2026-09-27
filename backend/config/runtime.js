const isNetlifyRuntime = Boolean(process.env.SITE_ID || process.env.NETLIFY);
module.exports = { isNetlifyRuntime };
