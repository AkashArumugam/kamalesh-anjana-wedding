/* ============================================================
   details.js  Everything personal about the wedding lives here.
   Type each item exactly as guests should read it.

   While preview is true, anything still blank shows a reminder.
   Set it to false before sharing: blank items then disappear.
   ============================================================ */
window.INVITE = {
  preview: false,

  groom: {
    name: 'Kamalesh',         // shown in large flowing letters, e.g. 'Arjun'
    fullName: 'Kamalesh P',     // shown on his card; leave blank to use name
    parents: '',       // e.g. 'Son of Mr. ... and Mrs. ...'
    about: '',         // optional line, e.g. his work
    photo: 'images/groom.jpg'  // a photo fills his doorway; a cut-out PNG with a see-through background stands free
  },
  bride: {
    name: 'Anjana',
    fullName: 'Anjana S S',
    parents: '',
    about: '',
    photo: 'images/bride.jpg'
  },
  firstName: 'groom',  // whose name comes first: 'groom' or 'bride'
  initials: 'K & A',       // e.g. 'A&K'
  nameStyle: 'script', // 'script' for flowing letters, 'serif' for plain capitals

  couplePicture: 'images/couple.jpg', // on the swing: a photo sits inside the wreath; a seated cut-out PNG sits on the seat
  couplePictureLegs: 0,// for a cut-out: how much of it hangs below the seat, 0 to 0.5

  wedding: {
    start: '2027-02-08T09:00:00+05:30', // for the countdown, Indian time: '2027-01-10T18:00:00+05:30'
    date: 'Monday, 8 February 2027', // how it reads, e.g. 'Sunday, 10 January 2027'
    time: '9:00 AM to 10:30 AM', // e.g. '6:00 PM'
    venue: 'Shanthi Sesha Mahal, Kolathur, Chennai',
    address: '72, Perambur Red Hills High Rd, Jothi Nagar, Roja Nagar, Lakshmipuram, Kolathur, Chennai, Tamil Nadu 600099',
    map: 'https://maps.app.goo.gl/CEEpurqgEJKoHcnG8' // Google Maps link
  },

  /* One block per function, in date order. Add or remove blocks freely.
     silk = [cloth, its shadow tone, border colour].  start and end are for calendars. */
  functions: [
    {
      name: 'Reception', tamil: 'வரவேற்பு',
      date: 'Sunday, 7 February 2027', time: '6:30 PM onwards', venue: '', dress: '', map: '',
      start: '2027-02-07T18:30:00+05:30', end: '',
      line: 'An evening of music, good food and warm welcomes.',
      silk: ['#0F6E7B', '#0A4855', '#D8572E']
    },
    {
      name: 'Wedding', tamil: 'முகூர்த்தம்',
      date: 'Monday, 8 February 2027', time: '9:00 AM to 10:30 AM', venue: '', dress: '', map: '',
      start: '2027-02-08T09:00:00+05:30', end: '2027-02-08T10:30:00+05:30',
      line: 'Before the sacred fire, two families become one.',
      silk: ['#B21F36', '#7A1226', '#1F8C6E']
    }
  ],

  /* Up to 8 photos. small is an optional lighter copy for the turning ring.
     alt describes the photo for guests who can't see it.
     focus keeps faces in view when a photo is cropped: 'across% down%' */
  album: [
    { src: 'images/photo1.jpg', small: 'images/photo1-small.jpg', alt: 'The couple in garlands, smiling', focus: '50% 35%' },
    { src: 'images/photo2.jpg', small: 'images/photo2-small.jpg', alt: 'The bride in a blue silk saree', focus: '50% 30%' },
    { src: 'images/photo3.jpg', small: 'images/photo3-small.jpg', alt: 'The couple sharing a smile', focus: '50% 30%' },
    { src: 'images/photo4.jpg', small: 'images/photo4-small.jpg', alt: 'The groom before a red curtain', focus: '60% 35%' },
    { src: 'images/photo5.jpg', small: 'images/photo5-small.jpg', alt: 'The groom kneeling with flowers for the bride', focus: '50% 45%' },
    { src: 'images/photo6.jpg', small: 'images/photo6-small.jpg', alt: 'The couple, foreheads together', focus: '50% 30%' },
    { src: 'images/photo7.jpg', small: 'images/photo7-small.jpg', alt: 'The couple holding hands', focus: '50% 30%' },
    { src: 'images/photo8.jpg', small: 'images/photo8-small.jpg', alt: 'Their hands joined, henna and bangles', focus: '50% 50%' },
  ],

  contacts: [
    // { name: 'Name', phone: '+91 98xxxxxxxx' },
  ],

  song: 'music/song.mp3',

  /* how scrolling feels, set separately for phones and computers.
     scrollPace: 1 is quick, higher is slower.  holdScrolls: when a section arrives it stays still for about this many full-screen scrolls; 0 = no pause */
  scrollPace: { phone: 0.55, desktop: 2.8 },
  holdScrolls: { phone: 1.1, desktop: 3 },   // on phones a section never holds for more than two swipes

  /* Wording. These are drafts, so change anything you like. */
  words: {
    plateTamil: 'திருமண அழைப்பிதழ்',
    plateKind: 'Wedding invitation',
    plateDear: 'Dear',
    plateEveryone: 'Family and friends',
    plateLine: 'a parrot has flown in with our letter',
    hero: 'invite you to their wedding',
    ribbon: ['அன்புடன் அழைக்கிறோம்', 'With love, we invite you', 'திருமண அழைப்பிதழ்'],
    letter: ['With the blessings of our elders', 'on a morning of flowers and lamps,', 'we invite you and your family', 'to share our joy, as our children', 'begin their life together.'],
    letterFrom: '',    // blank = 'The families of (names)'
    swingTitle: 'Swing with us a while',
    swingText: 'Between the songs and the rituals there is a swing, a little laughter, and a place kept for you.',
    venueTitle: 'Follow the lamps',
    dateTitle: 'Keep the day for us',
    albumTitle: 'Our album',
    verse: ['அன்பும் அறனும் உடைத்தாயின் இல்வாழ்க்கை', 'பண்பும் பயனும் அது.'],
    verseFrom: 'Thirukkural 45',
    verseMeaning: 'When a home is filled with love and virtue, that is its beauty and its reward.',
    closingTitle: 'Come, be the light in our day',
    closingText: 'Your presence is the blessing we are waiting for.',
    closingTamil: 'தங்கள் வருகையை அன்புடன் எதிர்நோக்குகிறோம்',
    footer: ''         // blank = 'With love, (names)'
  }
};
