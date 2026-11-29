const { withAppBuildGradle } = require('expo/config-plugins');

// Ninja shipped with Android CMake can still hit Windows MAX_PATH even when
// long paths are enabled. Ask CMake to hash long object paths before that limit.
module.exports = function withShortCmakePaths(config) {
  return withAppBuildGradle(config, (config) => {
    const marker = '// pyramid: short CMake object paths';
    if (!config.modResults.contents.includes(marker)) {
      config.modResults.contents += `\n${marker}\nandroid {\n    defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=240"\n            }\n        }\n    }\n}\n`;
    } else {
      config.modResults.contents = config.modResults.contents.replace(/-DCMAKE_OBJECT_PATH_MAX=\d+/, '-DCMAKE_OBJECT_PATH_MAX=240');
    }
    return config;
  });
};
