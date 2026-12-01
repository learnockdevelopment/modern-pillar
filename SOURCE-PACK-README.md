# ALCOVE · interior studio template with a 3D model on the table and scroll before/afters

A home page for an interior architecture studio, told in two moves. First, a Three.js hero: a white foam model of an apartment sits on the studio's oak table among material samples. Scrolling lifts it off the table, drops the furniture in, sweeps the real materials across every surface behind a warm line, then turns the lamps on at dusk. Then five rooms, each a pinned stage where a line crosses the photo from right to left and uncovers the finished room, with notes on what was found and what was done, and a site-day counter. Once the line has crossed, visitors drag it back to compare. After that come the studio statement, a 21-week process timeline, a materials board with hotspots, the studio, three service tiers, two client quotes and an enquiry form.

## Run it

It is static HTML, CSS and JavaScript with no build step. Serve the folder:

```
npx serve .
```

Then open the address it prints. ES modules do not run from `file://`, so double-clicking `index.html` will not work. Three.js 0.170 and Lenis load from jsDelivr, and the fonts from Google Fonts.

## Where things are

- `index.html`: all the copy, the five rooms (`section.ba`) and every other section.
- `css/style.css`: colours and fonts as custom properties at the top (sand, ink, clay, brass, olive, night), then each section, then the phone layout at 820px.
- `js/hero.js`: the whole 3D scene, built in code. The textures, the table and its samples, the model and its five rooms, the furniture, the material-sweep shader, the lights and the camera. `PHASES` and the `range(p, a, b)` calls in `apply()` set when each step happens.
- `js/main.js`: smooth scroll, the hero copy and captions, the before/after engine, the statement, the timeline, the materials hotspots, the counters and the form.
- `media/rooms/`: each room as `<room>-before.webp` and `<room>-after.webp` at 2400×1350, with 1280×720 copies in `sm/` for phones.
- `media/studio/`: the studio table and the materials flat-lay.
- `_tools/export.py` and `_tools/align.py`: turn your own photographs into those files, and check that each before lines up with its after.

## Make it yours

1. **Words and prices.** Change the studio name, the projects, the stats, the tiers and the contact details in `index.html`. The four hero captions are in `CAPS` near the top of `js/main.js`.
2. **Your own rooms.** Each room is one `section.ba`:

   ```html
   <section class="ba" data-ba="living" data-days="98" data-focus="50">
     <img class="ba__img ba__img--after"  data-src="living-after">
     <img class="ba__img ba__img--before" data-src="living-before">
     <span class="note note--before" data-x=".5" data-y=".3">What you found</span>
     <span class="note note--after"  data-x=".4" data-y=".72">What you did</span>
   ```

   `data-x` and `data-y` are positions on the 16:9 photo, from 0 to 1. The script maps them through the crop, so each note stays on its object at any screen size, and hides notes that fall outside it. `data-focus` (0 to 100) is the part of the photo kept in view on narrow screens. `data-days` is where the site-day counter stops. Add or remove sections freely.
3. **Your own photographs.** The before and after of a room must share the same camera, or the wipe will not line up. Real project photos work if you shoot the before and after from one tripod position. PROMPT.md has every prompt this site was made from: the befores were made by editing each after photo with the same camera kept. Save stills as `_raw/key/<room>_before.png` and `_raw/key/<room>_after.png` (plus `studio.png` and `materials.png`), run `python -I _tools/align.py` to see how far each pair drifted, then `python -I _tools/export.py`. If a pair has drifted, `align.py --write` saves `<room>_before_aligned.png`; rename it to `<room>_before.png` before you export. export.py needs Python 3 with Pillow; align.py also needs OpenCV and NumPy.
4. **The model.** The apartment, its five rooms and the furniture are lists of boxes and cylinders in `js/hero.js`. Change the floor plan in the `floors` and `wall()` calls, and move or swap pieces in the furniture blocks; each piece drops in on its own.
5. **The form.** It checks the fields and thanks the visitor, but it sends nothing. Point it at your booking or email service in the submit handler in `js/main.js`.

## Good to know

- The materials arrive through a small shader added to each standard material: behind a moving line the surface shows its real colour and finish, in front of it plain foam, with a warm glow on the line itself.
- The hero renders only while it is on screen, and the room photos load the phone size on narrow screens.
- Without WebGL the hero shows the studio photograph behind the opening copy, and the rest of the page works as normal.
- `window.ALCOVE.frame()` and `ALCOVE.hero.render()` draw a frame by hand, which helps when you test in a background tab.
- ALCOVE, its projects, its clients and its numbers are fictional, and every photograph was generated for this template. Replace them before you publish.

PROMPT.md is the build brief the site was made from.
