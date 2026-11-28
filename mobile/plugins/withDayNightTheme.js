const { withAndroidStyles } = require('@expo/config-plugins');

/**
 * Torna o tema nativo DayNight para que `useColorScheme()` reflita o modo
 * escuro do Android (Material 3 exige suporte a light/dark).
 * O prebuild do Expo gera `Theme.AppCompat.Light.NoActionBar` por padrão.
 */
module.exports = function withDayNightTheme(config) {
  return withAndroidStyles(config, (cfg) => {
    const styles = cfg.modResults;
    const appTheme = (styles.resources.style || []).find((s) => s.$ && s.$.name === 'AppTheme');
    if (appTheme) {
      appTheme.$.parent = 'Theme.AppCompat.DayNight.NoActionBar';
      appTheme.item = (appTheme.item || []).filter(
        (item) => !['android:textColor', 'android:statusBarColor'].includes(item.$.name),
      );
    }
    return cfg;
  });
};
