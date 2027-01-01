Realtime Database rules required for the standalone admin dashboard. Replace the current rules with the following only after reviewing the impact on other site features. This grants public read and the specified UID write access only to md_latest_works. All other paths remain denied unless separately configured.\n\n{
  "rules": {
    "md_latest_works": {
      ".read": true,
      ".write": "auth != null && auth.uid === 'klFzUxAG7pPBmUXpAiZpP5av5Vm2'"
    }
  }
}\n