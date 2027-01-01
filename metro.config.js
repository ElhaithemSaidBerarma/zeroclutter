const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = withNativeWind(getDefaultConfig(__dirname), { input: './global.css' });

// Screenshots in a browser with a sample library (tools/web-preview). Never on for app builds.
module.exports = process.env.WEB_PREVIEW === '1' ? require('./tools/web-preview/metro')(config) : config;
