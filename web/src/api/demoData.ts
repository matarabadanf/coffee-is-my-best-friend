import type { ClickRecord, CoinTransaction, DrinkId, UserId, UserPreferences } from "../types/models";
import { buildDefaultPreferences } from "./normalizers";

const DEMO_STORAGE_KEY = "coffee_bff_demo_v5";

interface DemoCafe {
  readonly name: string;
  readonly cc: string;
  readonly city: string;
  readonly lat: number;
  readonly lon: number;
}

const DEMO_CAFES: readonly DemoCafe[] = [
  { name: "KB Coffee Roasters", cc: "FR", city: "Paris", lat: 48.8794, lon: 2.3396 },
  { name: "Café Lomi", cc: "FR", city: "Paris", lat: 48.8915, lon: 2.3578 },
  { name: "Lot61 Coffee Roasters", cc: "NL", city: "Amsterdam", lat: 52.3688, lon: 4.8693 },
  { name: "Bocca Coffee", cc: "NL", city: "Amsterdam", lat: 52.3649, lon: 4.8886 },
  { name: "EMA Espresso Bar", cc: "CZ", city: "Prague", lat: 50.0885, lon: 14.4326 },
  { name: "Kavárna co hledá jméno", cc: "CZ", city: "Prague", lat: 50.0706, lon: 14.4046 },
  { name: "Nomad Coffee Lab", cc: "ES", city: "Barcelona", lat: 41.3888, lon: 2.1768 },
  { name: "Hola Coffee", cc: "ES", city: "Madrid", lat: 40.4091, lon: -3.7024 },
  { name: "Koffee Mameya", cc: "JP", city: "Tokyo", lat: 35.6673, lon: 139.7115 },
];

const SAMPLE_NOTES = [
  "",
  "",
  "",
  "Oat flat white",
  "Double espresso",
  "Specialty pour-over",
  "Matcha latte",
  "Airport fuel",
  "Afternoon pick-me-up",
  "Cold brew tonic",
] as const;

export interface DemoStorePayload {
  clicks: ClickRecord[];
  transactions: CoinTransaction[];
  preferences: Record<UserId, UserPreferences>;
}

function generateInitialDemoData(): DemoStorePayload {
  const now = Date.now();
  const hour = 3_600_000;
  const day = 86_400_000;

  const clicks: ClickRecord[] = [];
  let idCounter = 1;

  // Deterministic pseudo-random helper so demo looks rich across the entire year
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const userProfiles: readonly {
    user: UserId;
    homeCc: string;
    homeCity: string;
    trips: readonly { cc: string; city: string }[];
    drinks: readonly DrinkId[];
    rate: number;
  }[] = [
    {
      user: "Fer",
      homeCc: "FR",
      homeCity: "Paris",
      trips: [
        { cc: "ES", city: "Madrid" },
        { cc: "GB", city: "London" },
        { cc: "FR", city: "Lyon" },
        { cc: "IT", city: "Milan" },
      ],
      drinks: [1, 1, 1, 3, 2],
      rate: 0.72,
    },
    {
      user: "Bea",
      homeCc: "NL",
      homeCity: "Amsterdam",
      trips: [
        { cc: "ES", city: "Barcelona" },
        { cc: "JP", city: "Tokyo" },
        { cc: "NL", city: "Utrecht" },
        { cc: "PT", city: "Lisbon" },
      ],
      drinks: [2, 2, 1, 4, 3],
      rate: 0.68,
    },
    {
      user: "Cris",
      homeCc: "CZ",
      homeCity: "Prague",
      trips: [
        { cc: "IT", city: "Rome" },
        { cc: "AT", city: "Vienna" },
        { cc: "CZ", city: "Brno" },
        { cc: "DE", city: "Berlin" },
      ],
      drinks: [1, 1, 3, 3, 2],
      rate: 0.75,
    },
  ];

  // Generate 160 days of realistic activity across multiple months
  for (let d = 160; d >= 0; d--) {
    const baseDayMs = now - d * day;
    for (const p of userProfiles) {
      // Ensure active recent streak for all 3 users on last 4 days
      const forceToday = d <= 3;
      const roll = nextRand();
      if (!forceToday && roll > p.rate) continue;

      const cupsToday = forceToday ? (d === 0 ? 1 : 2) : roll < 0.28 ? 2 : 1;
      for (let c = 0; c < cupsToday; c++) {
        const hourOffset = c === 0 ? 8 + Math.floor(nextRand() * 4) : 14 + Math.floor(nextRand() * 5);
        const ts =
          d === 0
            ? now - (2 + idCounter % 4) * hour
            : baseDayMs - (12 - hourOffset) * hour;
        const onTrip = nextRand() < 0.14;
        const spot = onTrip
          ? p.trips[Math.floor(nextRand() * p.trips.length)]!
          : { cc: p.homeCc, city: p.homeCity };
        const drinkId = p.drinks[Math.floor(nextRand() * p.drinks.length)]!;
        const note = SAMPLE_NOTES[Math.floor(nextRand() * SAMPLE_NOTES.length)]!;
        const matchingCafes = DEMO_CAFES.filter(
          (cf) => cf.cc === spot.cc && cf.city === spot.city
        );
        const taggedCafe =
          matchingCafes.length > 0 && nextRand() < 0.28
            ? matchingCafes[Math.floor(nextRand() * matchingCafes.length)]!
            : null;
        const rating = taggedCafe ? (nextRand() < 0.65 ? 5 : 4) : undefined;

        clicks.push({
          id: `demo-click-${idCounter++}`,
          createdAtMs: ts,
          userName: p.user,
          value: 1,
          drinkId,
          countryCode: spot.cc,
          cityName: spot.city,
          ...(note ? { note } : {}),
          ...(taggedCafe
            ? {
                cafeName: taggedCafe.name,
                cafeLat: taggedCafe.lat,
                cafeLon: taggedCafe.lon,
                rating,
              }
            : {}),
        });
      }
    }
  }

  const latestClickIds = [...clicks]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 3)
    .map((c) => c.id);

  const transactions: CoinTransaction[] = [
    {
      id: "demo-tx-bonus-1",
      createdAtMs: now - 30 * day,
      userName: "Fer",
      amount: 1200,
      transactionType: "bonus",
      metadata: { note: "Demo starter coins" },
    },
    {
      id: "demo-tx-bonus-2",
      createdAtMs: now - 30 * day,
      userName: "Bea",
      amount: 1200,
      transactionType: "bonus",
      metadata: { note: "Demo starter coins" },
    },
    {
      id: "demo-tx-bonus-3",
      createdAtMs: now - 30 * day,
      userName: "Cris",
      amount: 1200,
      transactionType: "bonus",
      metadata: { note: "Demo starter coins" },
    },
    ...(latestClickIds[0]
      ? [
          {
            id: "demo-rx-1",
            createdAtMs: now - 300_000,
            userName: "Bea" as UserId,
            amount: 0,
            transactionType: "reaction",
            metadata: { click_id: latestClickIds[0], emoji: "🔥", active: true },
          },
          {
            id: "demo-rx-2",
            createdAtMs: now - 240_000,
            userName: "Cris" as UserId,
            amount: 0,
            transactionType: "reaction",
            metadata: { click_id: latestClickIds[0], emoji: "☕", active: true },
          },
        ]
      : []),
  ];

  return {
    clicks,
    transactions,
    preferences: buildDefaultPreferences(),
  };
}

export function loadDemoStore(): DemoStorePayload {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStorePayload;
      if (parsed && Array.isArray(parsed.clicks) && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const seed = generateInitialDemoData();
  saveDemoStore(seed);
  return seed;
}

export function saveDemoStore(payload: DemoStorePayload): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}
