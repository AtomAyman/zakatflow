# Zakatfolio social kit

Profile pictures, Instagram posts and a story, and banners for X, LinkedIn and YouTube. They follow the brand guide in `../README.md`, using the graphite and paper grounds from the premium direction.

- `png/`: the rendered images, named `zakatfolio-<use>-<size>.png`.
- `social.html`: the source for every image. Each one is a `.f` frame sized in pixels.
- `render.js`: re-renders every PNG from `social.html` with Playwright: `node docs/brand/social/render.js`.

The copy, handles, bios and launch plan live in the Claude Doc "Zakatfolio Social Kit".

**Open:** the promise line "Your numbers stay in your own spreadsheet." is being replaced, because Zakatfolio is adding its own database. Several images include that line (the tagline, promise and story posts, and the X, LinkedIn, YouTube and link-preview banners). Re-render them once the new line is chosen.
