// TeeteePor's Christmas Café Cottage — a cozy holiday birthday made of light,
// hot cocoa, little wishes, and a Three.js Christmas tree.
// Keep the quotes, commas and brackets when editing. Sample photos are retained; music credits live in bgm.
window.CONTENT = {
  name: 'TeeteePor',
  greeting: 'Starry Christmas',
  cafe: "TeeteePor's Christmas Café Cottage",
  palette: 'christmas',
  date: 'MERRY CHRISTMAS',

  bgm: {
    src: "./audio/101 Love x Heart's Timing.mp3",
    title: "101 Love x Heart's Timing",
    artist: 'Teetee x PorSuppakarn',
    source: 'https://www.youtube.com/watch?v=UKUraJsUkk0',
    license: 'CC BY DMD MUSIC',
    licenseUrl: 'https://www.youtube.com/watch?v=k4KQWVIGF3Y',
    duration: '3:15',
    volume: 0.52,
    loop: true,
  },

  photos: {
    hero: { src: 'photos/hero-christmas-wish.jpg', hint: 'Window portrait · a wish beneath the tree · portrait' },
    banner: { src: 'photos/banner.jpg', hint: 'Photo on the left-wall banner · portrait' },
    c1: { src: 'photos/card-01.jpg', hint: 'Photocard 01 · portrait' },
    c2: { src: 'photos/card-02.jpg', hint: 'Photocard 02 · portrait' },
    c3: { src: 'photos/card-03.jpg', hint: 'Photocard 03 · portrait' },
    c4: { src: 'photos/card-04.jpg', hint: 'Photocard 04 · portrait' },
    c5: { src: 'photos/card-05.jpg', hint: 'Photocard 05 · portrait' },
    f1: { src: 'photos/film-01.jpg', hint: 'Memory roll 01 · landscape' },
    f2: { src: 'photos/film-02.jpg', hint: 'Memory roll 02 · landscape' },
    f3: { src: 'photos/film-03.jpg', hint: 'Memory roll 03 · landscape' },
    f4: { src: 'photos/film-04.jpg', hint: 'Memory roll 04 · landscape' },
    f5: { src: 'photos/film-05.jpg', hint: 'Memory roll 05 · landscape' },
    f6: { src: 'photos/film-06.jpg', hint: 'Memory roll 06 · landscape' },
  },

  wish: {
    line: 'Under The Tree Make A Secret Wish',
    after: 'Your wish is safe in a stocking. Time for cake!',
  },
  angel: {
    title: 'One Christmas Portrait For The Birthday Star',
    caption: 'TeeteePor · XMAS',
  },

  // Text is printed on the back. Use \n for a line break.
  cards: [
    { photo: 'c1', no: '01', text: 'May your Christmas shine\nwith joy and love.' },
    { photo: 'c2', no: '02', text: 'Warm cocoa, bright laughter,\nand peaceful winter nights.' },
    { photo: 'c3', no: '03', text: 'May every Christmas wish\nfind you safely.' },
    { photo: 'c4', no: '04', text: 'Wrapped in warmth and\nsurrounded by love.' },
    { photo: 'c5', no: '05', text: 'A Merry Christmas and\na sparkling New Year.' },
  ],

  // Each capsule opens into one of the cottage's little blessing coupons.
  coupons: [
    { icon: '☕', title: 'Cocoa Pass', desc: 'Whenever it gets cold, I’ll keep a warm cup waiting for you.' },
    { icon: '🍪', title: 'Cookie Pass', desc: 'Today you have full permission to spoil yourself with one more sweet.' },
    { icon: '⭐', title: 'Wish Pass', desc: 'Pick the wish you want most — we’ll remember it together.' },
  ],

  // One line is one frame, in pull-out order. Leave date and text blank for photos only.
  film: {
    frames: [
      { photo: 'f1', date: '', text: '' },
      { photo: 'f2', date: '', text: '' },
      { photo: 'f3', date: '', text: '' },
      { photo: 'f4', date: '', text: '' },
      { photo: 'f5', date: '', text: '' },
      { photo: 'f6', date: '', text: '' },
    ],
    last: 'The next frame is for every Christmas we share.',
  },

 // Each note opens so it can be read in full. Audio can stay empty.
  guestbookSignature: 'Christmas Morning Glow',
  guestbook: [
    { from: 'The Tree-Top Elf', text: 'Merry Christmas, TeeteePor! May the brightest star on the tree light up every stage ahead, bringing warmth, laughter, and endless joy to you both.', audio: '' },
    { from: 'The Reindeer', text: 'May the snowy trail ahead always carry good company and steady steps, TeeteePor — every Christmas wish you hold is kept safe.', audio: '' },
    { from: 'The Snow-Night Courier', text: 'A Christmas-only note delivered through the snow for TeeteePor — may good luck, gentle warmth, and happiness stay with you both all year.', audio: '' },
  ],

  // Each item in body becomes its own paragraph. from is the signature; date may be empty.
  letter: {
to: 'Dear TeeteePor,',
    body: [
      'This Christmas, I lit a tiny café cottage just for the two of you — saved you a mug of spiced hot cocoa, a slice of holiday cake, and a whole room full of golden light.',
      'Looking back on this past year, thank you for every smile, every moment you shared with us, and every time you shone so brightly on stage and screen. Watching both of you grow and chase what you love has been the warmest gift of my year.',
      'Merry Christmas under the evergreen lights. May the new year bring you projects you love, people who cherish you, and endless reasons to smile — let’s keep walking together, and I’ll always be cheering you both on from here.',
    ],
    from: 'Vava',
    date: 'Starry Christmas · walking together & cheering for you both',
  },
  finale: 'Merry Christmas, TeeteePor. Take the last slice of cake, warm your hands by the hearth — let’s keep walking together, and thank you for being my favorite part of this year.',
};
