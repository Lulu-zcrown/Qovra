// Lets the web build live under a sub-path (for example /app on the website).
// Set EXPO_BASE_URL=/app when exporting; leave it unset for normal use.
module.exports = ({ config }) =>
  process.env.EXPO_BASE_URL
    ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL } }
    : config;
