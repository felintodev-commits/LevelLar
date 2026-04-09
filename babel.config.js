module.exports = function(api) {
  api.cache(false); // Mudamos de true para false para forçar o rebuild total
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'react-native-reanimated/plugin',
    ],
  };
};