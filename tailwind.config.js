/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    // Theme tokens (colors, fonts, radii) are added in task 0.2.
    extend: {},
  },
  plugins: [],
};
