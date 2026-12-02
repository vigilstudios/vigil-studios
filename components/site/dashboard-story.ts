export type DesignReviewPhase = "building" | "ready" | "reviewing" | "approved" | "locked";

export const designReview = {
  readyAt: 4570,
  opensAt: 5650,
  approvesAt: 7020,
  locksAt: 8300,
} as const;

export type StoryMotion = {
  playing?: boolean;
  productAdded?: boolean;
  reviewPhase?: DesignReviewPhase;
};

const domainConnectedAt = 5380;

export const domainConnection = {
  name: "northline.com",
  selectedAt: 1120,
  checksStartAt: 1800,
  dnsReadyAt: 2960,
  httpsReadyAt: 4000,
  reachabilityReadyAt: 4910,
  connectedAt: domainConnectedAt,
  celebrateAt: domainConnectedAt + 950,
} as const;

export const productStory = {
  item: {
    name: "Arc vessel",
    description: "A hand-glazed cobalt vase with a sculptural ring silhouette.",
    category: "Ceramics",
    price: "$68",
    status: "Published",
    tone: "good",
    photo: "vessel",
  },
  opensAt: 540,
  imageAt: 1150,
  titleAt: 1810,
  descriptionAt: 2350,
  priceAt: 4130,
  publishAt: 4690,
  addedAt: 5510,
} as const;

export const storyGuides = {
  website: "Watch Northline’s website take shape. Once it’s ready, you can review the design and approve it for launch.",
  domain: "Choose your domain and I’ll show you how Vigil verifies DNS and HTTPS before connecting it.",
  "lead-hub": "Every website inquiry lands here in Lead Hub, with the newest message at the top.",
  bookings: "Watch Jordan’s discovery call fill an open slot and appear on the calendar.",
  products: "Let’s add a photo and details for the Arc vessel, then publish it to Northline’s website.",
  overview: "Here’s how your website traffic and inquiries are trending, all in one view.",
} as const;

export type StoryView = keyof typeof storyGuides;

export const leadArrivals = [
  { initials: "JL", name: "Jordan Lee", subject: "Studio consultation", message: "Could we talk about a new studio space?", time: "Today, 9:41 AM", status: "New", tone: "blue", at: 1910 },
  { initials: "MC", name: "Morgan Chen", subject: "Workspace redesign", message: "Can you help refresh our workspace?", time: "Today, 9:42 AM", status: "New", tone: "blue", at: 2290 },
  { initials: "AB", name: "Avery Brooks", subject: "Studio visit", message: "Could I visit the studio this Friday?", time: "Today, 9:43 AM", status: "New", tone: "blue", at: 2690 },
  { initials: "DT", name: "Drew Torres", subject: "Custom collection", message: "Do you take on custom commissions?", time: "Today, 9:44 AM", status: "New", tone: "blue", at: 3100 },
  { initials: "RS", name: "Reese Singh", subject: "General inquiry", message: "Could you send me your studio hours?", time: "Today, 9:45 AM", status: "New", tone: "blue", at: 3490 },
  { initials: "SB", name: "Sam Bell", subject: "Arc vessel availability", message: "Is the Arc vessel still available?", time: "Today, 9:46 AM", status: "New", tone: "blue", at: 3890 },
] as const;

export const discoveryBooking = {
  customer: "Jordan Lee",
  initials: "JL",
  service: "Discovery call",
  day: "Wednesday, November 18",
  time: "10:30–11:00 AM",
  arrival: 1780,
  selection: 2660,
  confirmation: 3370,
} as const;
