module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'react-native-reanimated/plugin',
      [
        'module-resolver',
        {
          alias: {
            '@': './src',
            '@components': './src/components',
            '@screens': './src/screens',
            '@hooks': './src/hooks',
            '@store': './src/store',
            '@api': './src/api',
            '@types': './src/types',
            '@utils': './src/utils',
            '@theme': './src/theme',
            '@services': './src/services',
          },
        },
      ],
    ],
  };
};
