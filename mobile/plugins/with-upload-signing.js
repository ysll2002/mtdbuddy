// Signs local Android release builds with the Play upload key.
//
// The key never lives in the repo. Put these in ~/.gradle/gradle.properties
// on the build machine:
//   MTDBUDDY_UPLOAD_STORE_FILE=/absolute/path/to/upload.keystore
//   MTDBUDDY_UPLOAD_STORE_PASSWORD=...
//   MTDBUDDY_UPLOAD_KEY_ALIAS=upload
//   MTDBUDDY_UPLOAD_KEY_PASSWORD=...
// Without them, release builds fall back to the debug key (fine for testing,
// rejected by Play). EAS cloud builds use EAS-managed credentials instead.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// mtdbuddy-upload-signing';

module.exports = function withUploadSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARK)) return cfg;

    src = src.replace(
      /signingConfigs\s*\{/,
      `signingConfigs {
        ${MARK}
        upload {
            if (project.hasProperty('MTDBUDDY_UPLOAD_STORE_FILE')) {
                storeFile file(MTDBUDDY_UPLOAD_STORE_FILE)
                storePassword MTDBUDDY_UPLOAD_STORE_PASSWORD
                keyAlias MTDBUDDY_UPLOAD_KEY_ALIAS
                keyPassword MTDBUDDY_UPLOAD_KEY_PASSWORD
            }
        }`,
    );

    // In buildTypes.release, swap the debug signing config for the upload key
    // when it is configured.
    src = src.replace(
      /(release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig project.hasProperty('MTDBUDDY_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug`,
    );

    cfg.modResults.contents = src;
    return cfg;
  });
};
