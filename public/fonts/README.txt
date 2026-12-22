NEXUS ARENA - self-hosted fonts
================================

These font files are served from nexusarena.live itself so that visiting a page does not make your browser contact
Google or any other third party. They are open-licence fonts, redistributed under the SIL Open Font License,
Version 1.1 (full text in the LICENSE-*.txt files next to this README). No file here has been modified; each is the
unmodified "latin" subset published in the npm package named below (WOFF2).

Family     Copyright holder                                   Package (version)                  File
---------  -------------------------------------------------  ---------------------------------  --------------------------------
Inter      The Inter Project Authors (github.com/rsms/inter)  @fontsource-variable/inter 5.3.2   inter-latin-wght-normal.woff2
Orbitron   The Orbitron Project Authors                       @fontsource-variable/orbitron 5.3.1 orbitron-latin-wght-normal.woff2
                                                              (github.com/theleagueof/orbitron)
Rajdhani   Indian Type Foundry                                @fontsource/rajdhani 5.3.1          rajdhani-latin-500/600/700-normal.woff2

SHA-256 of the shipped files
----------------------------
7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90  inter-latin-wght-normal.woff2
c25a9f9da5d9f3db1bf2a01474722dc9b377675b7bbab6d0dfda6902794fd1ed  orbitron-latin-wght-normal.woff2
23afdb9b5b89b878fab04d80cc30bf41bb4f3f7e8be88e5f16a7cc7671cdb2dc  rajdhani-latin-500-normal.woff2
433a7007e4747a02a790167a6efa2625855f013970ba49b9b739a5d3db8b2601  rajdhani-latin-600-normal.woff2
5b7e4a6f97163c2636724d4de90304fc895653dcfe64c67a7a22f26331ca5c5f  rajdhani-latin-700-normal.woff2

Why: the earlier pages loaded these same three families from fonts.googleapis.com / fonts.gstatic.com. That sent every
visitor's IP address and browser details to Google and caused visible layout shift (CLS 0.28 on the policy pages in an
isolated slow-4G test). Self-hosting removes the third-party request; metric-matched fallback faces and preloading keep
the layout still while the fonts load (CLS 0.015-0.030 in the same test).

Do not replace these with proprietary fonts. Add any new font only with its licence file, its SHA-256 here, and a
re-run of: node scripts/verify-no-third-party.mjs --dist <built tree>
