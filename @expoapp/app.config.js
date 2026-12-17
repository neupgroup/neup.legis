/* Adds build-time logger credentials from the local environment to Expo runtime config. */
const application = require('./@base/application.json');
const identity = require('./@base/identity.json');

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    appName: identity.name,
    basepath: process.env.EXPO_PUBLIC_APP_BASEPATH ?? application.basepath,
    NEUP_LOGGER_PROJECT_ID: process.env.NEUP_LOGGER_PROJECT_ID,
    NEUP_LOGGER_INGEST_KEY: process.env.NEUP_LOGGER_INGEST_KEY,
  },
});
