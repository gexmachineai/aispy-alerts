export const SEED = {
  mission:
    "To be faithful to Christ in the small things every day, so that by His grace I become a disciplined, consistent man who stewards my time, body, mind, money, and relationships well, and compounds that into the life He's calling me to.",
  verse: {
    reference: "Luke 16:10",
    text: "Whoever can be trusted with very little can also be trusted with much",
  },
  location: {
    name: "Athens, GA",
    lat: 33.9519,
    lon: -83.3576,
  },
  timeline: [
    { id: "wake", label: "Wake + prayer", time: "07:00", solar: null },
    { id: "sunrise", label: "Sunrise outside", time: null, solar: "sunrise" },
    { id: "trading", label: "Trading", time: "07:30", solar: null },
    { id: "midday", label: "Midday walk outside", time: "12:00", solar: null },
    { id: "sunset", label: "Sunset — dim lights", time: null, solar: "sunset" },
    { id: "screens", label: "Screens down + reflection", time: "22:00", solar: null },
    { id: "lights", label: "Lights out", time: "23:00", solar: null },
  ],
  pillars: [
    {
      id: "rhythm",
      name: "Rhythm",
      habits: [
        { id: "wake", name: "Wake 7:00 AM" },
        { id: "light", name: "Outside light within 30 min of waking" },
        { id: "caffeine", name: "Caffeine done by noon" },
        { id: "dim", name: "Dim warm lights after sunset" },
        { id: "lights-out", name: "Lights out 11:00 PM" },
      ],
    },
    {
      id: "faith",
      name: "Faith",
      habits: [
        { id: "prayer", name: "Prayer and Scripture before phone" },
        { id: "evening", name: "Evening reflection" },
      ],
    },
    {
      id: "body",
      name: "Body",
      habits: [{ id: "train", name: "Train or walk outdoors in daylight" }],
    },
    {
      id: "mind",
      name: "Mind",
      habits: [
        { id: "read", name: "Read 10 pages" },
        { id: "focus", name: "Focused work block before scrolling" },
      ],
    },
    {
      id: "work",
      name: "Work",
      habits: [{ id: "forward", name: "Projects organized and moved forward" }],
    },
    {
      id: "people",
      name: "People",
      habits: [{ id: "love", name: "One intentional act of love or service" }],
    },
  ],
  projects: [
    { id: "trading", name: "Trading", projects: [] },
    { id: "real-estate", name: "Real estate", projects: [] },
    { id: "grok-bot", name: "Grok Bot consulting", projects: [] },
  ],
  objectives: [],
};
