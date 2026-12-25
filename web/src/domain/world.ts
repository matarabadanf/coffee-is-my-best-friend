import {
  USERS,
  type CityVisitStat,
  type ClickRecord,
  type CountryInfo,
  type FlightHop,
  type PassportStats,
  type UserId,
  type UserPreferences,
} from "../types/models";

export const USER_MAP_COLORS: Readonly<Record<UserId, string>> = {
  Fer: "#663399",
  Bea: "#F43F5E",
  Cris: "#0284C7",
};

export const USER_DEFAULT_COUNTRIES: Readonly<Record<UserId, string>> = {
  Bea: "NL",
  Fer: "FR",
  Cris: "CZ",
};

export const USER_DEFAULT_CITIES: Readonly<Record<UserId, string>> = {
  Bea: "Amsterdam",
  Fer: "Paris",
  Cris: "Prague",
};

export const DEFAULT_COUNTRY = "ES";
export const DEFAULT_CITY = "Madrid";

export const COUNTRIES: readonly CountryInfo[] = [
  // Special In-Flight
  { code: "PLANE", name: "In Flight (30,000 ft)", flag: "✈️", continent: "Sky", lat: 46.5, lon: 2.5, capital: "Cruising Altitude", cities: ["Cruising Altitude", "Transatlantic", "Over Europe", "Over Asia"] },
  // Europe
  { code: "ES", name: "Spain", flag: "🇪🇸", continent: "Europe", lat: 40.4168, lon: -3.7038, capital: "Madrid", cities: ["Madrid", "Barcelona", "Valencia", "Seville", "Bilbao", "Malaga", "Alcobendas", "Granada", "San Sebastian"] },
  { code: "FR", name: "France", flag: "🇫🇷", continent: "Europe", lat: 48.8566, lon: 2.3522, capital: "Paris", cities: ["Paris", "Lyon", "Marseille", "Bordeaux", "Nice", "Toulouse", "Strasbourg", "Lille"] },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", continent: "Europe", lat: 52.3676, lon: 4.9041, capital: "Amsterdam", cities: ["Amsterdam", "Rotterdam", "Utrecht", "The Hague", "Eindhoven", "Haarlem", "Delft"] },
  { code: "CZ", name: "Czech Republic", flag: "🇨🇿", continent: "Europe", lat: 50.0755, lon: 14.4378, capital: "Prague", cities: ["Prague", "Brno", "Ostrava", "Plzen", "Cesky Krumlov"] },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", continent: "Europe", lat: 51.5074, lon: -0.1278, capital: "London", cities: ["London", "Edinburgh", "Manchester", "Oxford", "Cambridge", "Bristol", "Bath"] },
  { code: "IT", name: "Italy", flag: "🇮🇹", continent: "Europe", lat: 41.9028, lon: 12.4964, capital: "Rome", cities: ["Rome", "Milan", "Florence", "Venice", "Naples", "Bologna", "Turin"] },
  { code: "DE", name: "Germany", flag: "🇩🇪", continent: "Europe", lat: 52.52, lon: 13.405, capital: "Berlin", cities: ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne", "Stuttgart"] },
  { code: "PT", name: "Portugal", flag: "🇵🇹", continent: "Europe", lat: 38.7223, lon: -9.1393, capital: "Lisbon", cities: ["Lisbon", "Porto", "Faro", "Coimbra", "Madeira"] },
  { code: "BE", name: "Belgium", flag: "🇧🇪", continent: "Europe", lat: 50.8503, lon: 4.3517, capital: "Brussels", cities: ["Brussels", "Antwerp", "Ghent", "Bruges"] },
  { code: "CH", name: "Switzerland", flag: "🇨🇭", continent: "Europe", lat: 46.948, lon: 7.4474, capital: "Bern", cities: ["Zurich", "Geneva", "Bern", "Basel", "Lucerne"] },
  { code: "AT", name: "Austria", flag: "🇦🇹", continent: "Europe", lat: 48.2082, lon: 16.3738, capital: "Vienna", cities: ["Vienna", "Salzburg", "Innsbruck", "Graz"] },
  { code: "GR", name: "Greece", flag: "🇬🇷", continent: "Europe", lat: 37.9838, lon: 23.7275, capital: "Athens", cities: ["Athens", "Thessaloniki", "Santorini", "Crete"] },
  { code: "IE", name: "Ireland", flag: "🇮🇪", continent: "Europe", lat: 53.3498, lon: -6.2603, capital: "Dublin", cities: ["Dublin", "Cork", "Galway"] },
  { code: "DK", name: "Denmark", flag: "🇩🇰", continent: "Europe", lat: 55.6761, lon: 12.5683, capital: "Copenhagen", cities: ["Copenhagen", "Aarhus"] },
  { code: "SE", name: "Sweden", flag: "🇸🇪", continent: "Europe", lat: 59.3293, lon: 18.0686, capital: "Stockholm", cities: ["Stockholm", "Gothenburg", "Malmo"] },
  { code: "NO", name: "Norway", flag: "🇳🇴", continent: "Europe", lat: 59.9139, lon: 10.7522, capital: "Oslo", cities: ["Oslo", "Bergen", "Tromso"] },
  { code: "FI", name: "Finland", flag: "🇫🇮", continent: "Europe", lat: 60.1699, lon: 24.9384, capital: "Helsinki", cities: ["Helsinki", "Tampere"] },
  { code: "IS", name: "Iceland", flag: "🇮🇸", continent: "Europe", lat: 64.1466, lon: -21.9426, capital: "Reykjavik", cities: ["Reykjavik"] },
  { code: "PL", name: "Poland", flag: "🇵🇱", continent: "Europe", lat: 52.2297, lon: 21.0122, capital: "Warsaw", cities: ["Warsaw", "Krakow", "Gdansk", "Wroclaw"] },
  { code: "HU", name: "Hungary", flag: "🇭🇺", continent: "Europe", lat: 47.4979, lon: 19.0402, capital: "Budapest", cities: ["Budapest"] },
  { code: "HR", name: "Croatia", flag: "🇭🇷", continent: "Europe", lat: 45.815, lon: 15.9819, capital: "Zagreb", cities: ["Zagreb", "Split", "Dubrovnik"] },
  { code: "RO", name: "Romania", flag: "🇷🇴", continent: "Europe", lat: 44.4268, lon: 26.1025, capital: "Bucharest", cities: ["Bucharest", "Cluj-Napoca"] },
  { code: "SK", name: "Slovakia", flag: "🇸🇰", continent: "Europe", lat: 48.1486, lon: 17.1077, capital: "Bratislava", cities: ["Bratislava"] },
  { code: "SI", name: "Slovenia", flag: "🇸🇮", continent: "Europe", lat: 46.0569, lon: 14.5058, capital: "Ljubljana", cities: ["Ljubljana"] },
  { code: "LU", name: "Luxembourg", flag: "🇱🇺", continent: "Europe", lat: 49.6116, lon: 6.1319, capital: "Luxembourg", cities: ["Luxembourg"] },
  { code: "AD", name: "Andorra", flag: "🇦🇩", continent: "Europe", lat: 42.5063, lon: 1.5218, capital: "Andorra la Vella", cities: ["Andorra la Vella"] },
  // Americas
  { code: "US", name: "United States", flag: "🇺🇸", continent: "North America", lat: 38.9072, lon: -77.0369, capital: "Washington, D.C.", cities: ["New York", "San Francisco", "Los Angeles", "Chicago", "Seattle", "Boston", "Miami", "Austin", "Washington, D.C."] },
  { code: "CA", name: "Canada", flag: "🇨🇦", continent: "North America", lat: 45.4215, lon: -75.6972, capital: "Ottawa", cities: ["Toronto", "Montreal", "Vancouver", "Ottawa", "Quebec City"] },
  { code: "MX", name: "Mexico", flag: "🇲🇽", continent: "North America", lat: 19.4326, lon: -99.1332, capital: "Mexico City", cities: ["Mexico City", "Guadalajara", "Oaxaca", "Cancun"] },
  { code: "CO", name: "Colombia", flag: "🇨🇴", continent: "South America", lat: 4.711, lon: -74.0721, capital: "Bogota", cities: ["Bogota", "Medellin", "Cartagena"] },
  { code: "BR", name: "Brazil", flag: "🇧🇷", continent: "South America", lat: -15.7975, lon: -47.8919, capital: "Brasilia", cities: ["Sao Paulo", "Rio de Janeiro", "Brasilia"] },
  { code: "AR", name: "Argentina", flag: "🇦🇷", continent: "South America", lat: -34.6037, lon: -58.3816, capital: "Buenos Aires", cities: ["Buenos Aires", "Mendoza", "Cordoba"] },
  { code: "CL", name: "Chile", flag: "🇨🇱", continent: "South America", lat: -33.4489, lon: -70.6693, capital: "Santiago", cities: ["Santiago", "Valparaiso"] },
  { code: "PE", name: "Peru", flag: "🇵🇪", continent: "South America", lat: -12.0464, lon: -77.0428, capital: "Lima", cities: ["Lima", "Cusco"] },
  // Asia & Oceania & Africa
  { code: "JP", name: "Japan", flag: "🇯🇵", continent: "Asia", lat: 35.6762, lon: 139.6503, capital: "Tokyo", cities: ["Tokyo", "Kyoto", "Osaka", "Sapporo", "Fukuoka"] },
  { code: "KR", name: "South Korea", flag: "🇰🇷", continent: "Asia", lat: 37.5665, lon: 126.978, capital: "Seoul", cities: ["Seoul", "Busan", "Jeju"] },
  { code: "TH", name: "Thailand", flag: "🇹🇭", continent: "Asia", lat: 13.7563, lon: 100.5018, capital: "Bangkok", cities: ["Bangkok", "Chiang Mai", "Phuket"] },
  { code: "VN", name: "Vietnam", flag: "🇻🇳", continent: "Asia", lat: 21.0285, lon: 105.8542, capital: "Hanoi", cities: ["Hanoi", "Ho Chi Minh City", "Da Nang"] },
  { code: "SG", name: "Singapore", flag: "🇸🇬", continent: "Asia", lat: 1.3521, lon: 103.8198, capital: "Singapore", cities: ["Singapore"] },
  { code: "TW", name: "Taiwan", flag: "🇹🇼", continent: "Asia", lat: 25.033, lon: 121.5654, capital: "Taipei", cities: ["Taipei", "Taichung", "Tainan"] },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", continent: "Asia", lat: 25.2048, lon: 55.2708, capital: "Abu Dhabi", cities: ["Dubai", "Abu Dhabi"] },
  { code: "TR", name: "Turkey", flag: "🇹🇷", continent: "Asia", lat: 39.9334, lon: 32.8597, capital: "Ankara", cities: ["Istanbul", "Ankara", "Izmir"] },
  { code: "AU", name: "Australia", flag: "🇦🇺", continent: "Oceania", lat: -33.8688, lon: 151.2093, capital: "Canberra", cities: ["Melbourne", "Sydney", "Brisbane", "Perth"] },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿", continent: "Oceania", lat: -41.2865, lon: 174.7762, capital: "Wellington", cities: ["Auckland", "Wellington", "Queenstown"] },
  { code: "MA", name: "Morocco", flag: "🇲🇦", continent: "Africa", lat: 33.9716, lon: -6.8498, capital: "Rabat", cities: ["Marrakech", "Casablanca", "Rabat", "Fes"] },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", continent: "Africa", lat: -33.9249, lon: 18.4241, capital: "Pretoria", cities: ["Cape Town", "Johannesburg"] },
  { code: "ET", name: "Ethiopia", flag: "🇪🇹", continent: "Africa", lat: 9.03, lon: 38.74, capital: "Addis Ababa", cities: ["Addis Ababa"] },
];

const COUNTRY_MAP: ReadonlyMap<string, CountryInfo> = new Map(
  COUNTRIES.map((c) => [c.code, c])
);

const CITY_COORDS: Readonly<Record<string, readonly [number, number]>> = {
  "ES:Madrid": [40.4168, -3.7038],
  "ES:Barcelona": [41.3874, 2.1686],
  "ES:Valencia": [39.4699, -0.3763],
  "ES:Seville": [37.3891, -5.9845],
  "ES:Bilbao": [43.263, -2.935],
  "ES:Malaga": [36.7213, -4.4214],
  "ES:Alcobendas": [40.5475, -3.642],
  "ES:Granada": [37.1773, -3.5986],
  "ES:San Sebastian": [43.3183, -1.9812],
  "FR:Paris": [48.8566, 2.3522],
  "FR:Lyon": [45.764, 4.8357],
  "FR:Marseille": [43.2965, 5.3698],
  "FR:Bordeaux": [44.8378, -0.5792],
  "FR:Nice": [43.7102, 7.262],
  "FR:Toulouse": [43.6047, 1.4442],
  "FR:Strasbourg": [48.5734, 7.7521],
  "FR:Lille": [50.6292, 3.0573],
  "NL:Amsterdam": [52.3676, 4.9041],
  "NL:Rotterdam": [51.9244, 4.4777],
  "NL:Utrecht": [52.0907, 5.1214],
  "NL:The Hague": [52.0705, 4.3007],
  "NL:Eindhoven": [51.4416, 5.4697],
  "NL:Haarlem": [52.3874, 4.6462],
  "NL:Delft": [52.0116, 4.3571],
  "CZ:Prague": [50.0755, 14.4378],
  "CZ:Brno": [49.1951, 16.6068],
  "CZ:Ostrava": [49.8209, 18.2625],
  "CZ:Plzen": [49.7384, 13.3736],
  "CZ:Cesky Krumlov": [48.8127, 14.3175],
  "GB:London": [51.5074, -0.1278],
  "GB:Edinburgh": [55.9533, -3.1883],
  "GB:Manchester": [53.4808, -2.2426],
  "IT:Rome": [41.9028, 12.4964],
  "IT:Milan": [45.4642, 9.19],
  "IT:Florence": [43.7696, 11.2558],
  "IT:Venice": [45.4408, 12.3155],
  "IT:Naples": [40.8518, 14.2681],
  "DE:Berlin": [52.52, 13.405],
  "DE:Munich": [48.1351, 11.582],
  "DE:Hamburg": [53.5511, 9.9937],
  "DE:Frankfurt": [50.1109, 8.6821],
  "PT:Lisbon": [38.7223, -9.1393],
  "PT:Porto": [41.1579, -8.6291],
  "BE:Brussels": [50.8503, 4.3517],
  "BE:Antwerp": [51.2194, 4.4025],
  "BE:Ghent": [51.0543, 3.7174],
  "BE:Bruges": [51.2093, 3.2247],
  "CH:Zurich": [47.3769, 8.5417],
  "CH:Geneva": [46.2044, 6.1432],
  "AT:Vienna": [48.2082, 16.3738],
  "US:New York": [40.7128, -74.006],
  "US:San Francisco": [37.7749, -122.4194],
  "US:Los Angeles": [34.0522, -118.2437],
  "US:Seattle": [47.6062, -122.3321],
  "US:Chicago": [41.8781, -87.6298],
  "JP:Tokyo": [35.6762, 139.6503],
  "JP:Kyoto": [35.0116, 135.7681],
  "JP:Osaka": [34.6937, 135.5023],
  "AU:Melbourne": [-37.8136, 144.9631],
  "AU:Sydney": [-33.8688, 151.2093],
  "TR:Istanbul": [41.0082, 28.9784],
};

export function getCountryInfo(code: string): CountryInfo {
  return (
    COUNTRY_MAP.get(code.toUpperCase()) ?? {
      code: code || DEFAULT_COUNTRY,
      name: code || "Spain",
      flag: "🏳️",
      continent: "Unknown",
      lat: 40.4168,
      lon: -3.7038,
      capital: "",
      cities: [],
    }
  );
}

export function getCityCoordinates(
  countryCode: string,
  cityName: string
): readonly [number, number] {
  const code = countryCode.toUpperCase();
  const key = `${code}:${cityName.trim()}`;
  const exact = CITY_COORDS[key];
  if (exact) {
    return exact;
  }
  const country = getCountryInfo(code);
  return [country.lat, country.lon];
}

export function isCapitalCity(countryCode: string, cityName: string): boolean {
  const country = COUNTRY_MAP.get(countryCode.toUpperCase());
  if (!country || !cityName) return false;
  return country.capital.toLowerCase() === cityName.trim().toLowerCase();
}

export function haversineKm(
  a: readonly [number, number],
  b: readonly [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function computePassportStats(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  userFilter: UserId | "ALL",
  drinkFilter: "all" | "coffee" | "tea"
): PassportStats {
  const cityMap = new Map<
    string,
    {
      countryCode: string;
      countryName: string;
      flag: string;
      cityName: string;
      lat: number;
      lon: number;
      totalDrinks: number;
      coffeeCount: number;
      teaCount: number;
      firstVisitedMs: number;
      lastVisitedMs: number;
      byUser: Record<UserId, number>;
    }
  >();
  const countryCounts: Record<string, number> = {};
  const continents = new Set<string>();
  let totalDrinks = 0;

  const sorted = [...clicks].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const lastLocationByUser = new Map<
    UserId,
    { key: string; cityName: string; coords: readonly [number, number] }
  >();
  const flightHops: FlightHop[] = [];
  let totalDistanceKm = 0;

  for (const click of sorted) {
    if (userFilter !== "ALL" && click.userName !== userFilter) continue;
    const isCoffee = click.drinkId === 1 || click.drinkId === 3;
    if (drinkFilter === "coffee" && !isCoffee) continue;
    if (drinkFilter === "tea" && isCoffee) continue;

    const userPref = preferences[click.userName];
    const countryCode = (click.countryCode || userPref.defaultCountry || DEFAULT_COUNTRY).toUpperCase();
    const cityName = (click.cityName || userPref.defaultCity || DEFAULT_CITY).trim();
    const info = getCountryInfo(countryCode);
    const coords = getCityCoordinates(countryCode, cityName);

    totalDrinks += click.value;
    countryCounts[countryCode] = (countryCounts[countryCode] ?? 0) + click.value;
    if (info.continent !== "Unknown" && info.continent !== "Sky") {
      continents.add(info.continent);
    }

    const key = `${countryCode}:${cityName}`;
    let entry = cityMap.get(key);
    if (!entry) {
      entry = {
        countryCode,
        countryName: info.name,
        flag: info.flag,
        cityName,
        lat: coords[0],
        lon: coords[1],
        totalDrinks: 0,
        coffeeCount: 0,
        teaCount: 0,
        firstVisitedMs: click.createdAtMs,
        lastVisitedMs: click.createdAtMs,
        byUser: { Cris: 0, Bea: 0, Fer: 0 },
      };
      cityMap.set(key, entry);
    } else {
      if (click.createdAtMs < entry.firstVisitedMs) entry.firstVisitedMs = click.createdAtMs;
      if (click.createdAtMs > entry.lastVisitedMs) entry.lastVisitedMs = click.createdAtMs;
    }

    entry.totalDrinks += click.value;
    if (isCoffee) {
      entry.coffeeCount += click.value;
    } else {
      entry.teaCount += click.value;
    }
    entry.byUser[click.userName] += click.value;

    // Track chronological travel hops (> 25 km between distinct real cities)
    if (countryCode !== "PLANE") {
      const prev = lastLocationByUser.get(click.userName);
      if (prev && prev.key !== key) {
        const dist = haversineKm(prev.coords, coords);
        if (dist >= 25) {
          totalDistanceKm += dist;
          flightHops.push({
            id: `${click.userName}-${click.id}`,
            userName: click.userName,
            fromCity: prev.cityName,
            toCity: cityName,
            fromCoords: prev.coords,
            toCoords: coords,
            distanceKm: dist,
            timestampMs: click.createdAtMs,
          });
        }
      }
      lastLocationByUser.set(click.userName, { key, cityName, coords });
    }
  }

  const cities: CityVisitStat[] = Array.from(cityMap.entries())
    .map(([key, val]) => ({ key, ...val }))
    .sort((a, b) => b.totalDrinks - a.totalDrinks);

  const uniqueCountries = Object.keys(countryCounts).filter((c) => c !== "PLANE").length;

  return {
    totalDrinks,
    uniqueCountries,
    uniqueCities: cities.length,
    uniqueContinents: continents.size,
    totalDistanceKm,
    cities,
    flightHops,
    countryCounts,
  };
}

export interface TravelLeaderRow {
  readonly userName: UserId;
  readonly countries: number;
  readonly cities: number;
  readonly continents: number;
}

export function computeTravelLeaderboard(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  drinkFilter: "all" | "coffee" | "tea"
): readonly TravelLeaderRow[] {
  return USERS.map((u) => {
    const stats = computePassportStats(clicks, preferences, u, drinkFilter);
    return {
      userName: u,
      countries: stats.uniqueCountries,
      cities: stats.uniqueCities,
      continents: stats.uniqueContinents,
    };
  }).sort((a, b) => b.countries - a.countries || b.cities - a.cities);
}
