const { withAndroidManifest, withAppBuildGradle, withDangerousMod, AndroidConfig } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SUPPORTED_LOCALES = ['en', 'pt-BR'];

// Permissões adicionadas por bibliotecas/template do Expo que o app não usa.
// Ficam como tools:node="remove" para sumirem no merge do AndroidManifest.
const UNUSED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.VIBRATE',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

function withLocalesConfig(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const resXml = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(resXml, { recursive: true });
      const body = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<locale-config xmlns:android="http://schemas.android.com/apk/res/android">',
        ...SUPPORTED_LOCALES.map((locale) => `  <locale android:name="${locale}"/>`),
        '</locale-config>',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(resXml, 'locales_config.xml'), body);
      return cfg;
    },
  ]);
}

function withManifestCleanup(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = manifest.$ || {};
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';

    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    mainApplication.$ = mainApplication.$ || {};
    mainApplication.$['android:localeConfig'] = '@xml/locales_config';

    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const byName = new Map(
      manifest['uses-permission']
        .filter((item) => item.$ && item.$['android:name'])
        .map((item) => [item.$['android:name'], item]),
    );
    for (const name of UNUSED_PERMISSIONS) {
      const existing = byName.get(name);
      if (existing) {
        existing.$['tools:node'] = 'remove';
      } else {
        manifest['uses-permission'].push({
          $: { 'android:name': name, 'tools:node': 'remove' },
        });
      }
    }
    return cfg;
  });
}

function withArmOnlyPackaging(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') return cfg;
    const marker = '// FT_ARM_ONLY_PACKAGING';
    if (!cfg.modResults.contents.includes(marker)) {
      cfg.modResults.contents += [
        '',
        marker,
        'android {',
        '    packagingOptions {',
        '        jniLibs {',
        '            excludes += ["lib/x86/**", "lib/x86_64/**"]',
        '        }',
        '    }',
        '}',
        '',
      ].join('\n');
    }
    return cfg;
  });
}

/** F-Droid: idiomas suportados (en base, pt-BR) + limpeza de permissões e ABIs. */
module.exports = function withAndroidCleanup(config) {
  return withArmOnlyPackaging(withManifestCleanup(withLocalesConfig(config)));
};
