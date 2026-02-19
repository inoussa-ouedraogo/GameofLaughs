module.exports = {
  preset: "jest-expo",
  testMatch: ["**/tests/**/*.test.ts"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native|react-clone-referenced-element|expo(nent)?|@expo(nent)?/.*|@expo/.*|expo-av|expo-file-system))",
  ],
};
