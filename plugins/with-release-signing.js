// Signs Android release builds with your own upload key instead of the debug key.
//
// The key and its passwords never live in this repo. Put them in ~/.gradle/gradle.properties:
//
//   LIONPANDA_UPLOAD_STORE_FILE=/Users/you/keys/lionpanda-upload.jks
//   LIONPANDA_UPLOAD_KEY_ALIAS=upload
//   LIONPANDA_UPLOAD_STORE_PASSWORD=...
//   LIONPANDA_UPLOAD_KEY_PASSWORD=...
//
// Without those properties, release builds fall back to the debug key (fine for testing, not for Google Play).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// lionpanda: release signing';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (g.includes(MARK)) return cfg;

    // 1. A "release" signing config that reads the upload key from Gradle properties.
    g = g.replace(
      /signingConfigs \{\n(\s*)debug \{/,
      (m, indent) => `signingConfigs {
${indent}${MARK}
${indent}if (project.hasProperty('LIONPANDA_UPLOAD_STORE_FILE')) {
${indent}    release {
${indent}        storeFile file(LIONPANDA_UPLOAD_STORE_FILE)
${indent}        storePassword LIONPANDA_UPLOAD_STORE_PASSWORD
${indent}        keyAlias LIONPANDA_UPLOAD_KEY_ALIAS
${indent}        keyPassword LIONPANDA_UPLOAD_KEY_PASSWORD
${indent}    }
${indent}}
${indent}debug {`,
    );

    // 2. Use it for the release build type when it exists.
    g = g.replace(
      /(release \{\n\s*\/\/ Caution![^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*)signingConfig signingConfigs\.debug/,
      `$1signingConfig signingConfigs.findByName('release') ?: signingConfigs.debug`,
    );

    if (!g.includes("signingConfigs.findByName('release')")) {
      throw new Error('with-release-signing: could not find the release build type in app/build.gradle');
    }
    cfg.modResults.contents = g;
    return cfg;
  });
};
