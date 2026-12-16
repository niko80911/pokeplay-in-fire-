# POKÉPLAY IN FIRE

A fan-made, top-down pixel-art creature RPG built with Expo and React Native.

## Current playable slice
- Touch D-pad exploration across a compact route map.
- Tall grass encounters and turn-based battles.
- Starter party, HP/EXP/level progression, potions and capture attempts.
- Journal, party and Pokédex panels.
- Local save support (AsyncStorage).
- Android APK via EAS Build (preview profile).

## Run locally
```bash
npm install
npx expo start
```

## Android APK
```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
```

This is an unofficial fan project and is not affiliated with or endorsed by Nintendo, The Pokémon Company, or Game Freak. Names and marks belong to their respective owners. Replace placeholder/original art with properly licensed assets before distribution.
