import type { Airport } from "@/domain/airfare/types";

export type AirportOption = Airport;

export const sampleAirports: Airport[] = [
  // India - Primary Hubs & Focus Cities
  { code: "DEL", city: "Delhi", name: "Indira Gandhi International", country: "India" },
  { code: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International", country: "India" },
  { code: "IXC", city: "Chandigarh", name: "Shaheed Bhagat Singh International", country: "India" },
  { code: "BLR", city: "Bengaluru", name: "Kempegowda International", country: "India" },
  { code: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International", country: "India" },
  { code: "MAA", city: "Chennai", name: "Chennai International", country: "India" },
  { code: "CCU", city: "Kolkata", name: "Netaji Subhash Chandra Bose International", country: "India" },
  { code: "GOI", city: "Goa (Dabolim)", name: "Dabolim Airport", country: "India" },
  { code: "GOX", city: "Goa (Mopa)", name: "Manohar International Airport", country: "India" },
  { code: "PNQ", city: "Pune", name: "Pune International Airport", country: "India" },
  { code: "AMD", city: "Ahmedabad", name: "Sardar Vallabhbhai Patel International", country: "India" },
  { code: "COK", city: "Kochi", name: "Cochin International Airport", country: "India" },
  { code: "JAI", city: "Jaipur", name: "Jaipur International Airport", country: "India" },
  { code: "LKO", city: "Lucknow", name: "Chaudhary Charan Singh International", country: "India" },
  { code: "ATQ", city: "Amritsar", name: "Sri Guru Ram Dass Jee International", country: "India" },
  { code: "VNS", city: "Varanasi", name: "Lal Bahadur Shastri International", country: "India" },
  { code: "PAT", city: "Patna", name: "Jay Prakash Narayan Airport", country: "India" },
  { code: "GAU", city: "Guwahati", name: "Lokpriya Gopinath Bordoloi International", country: "India" },
  { code: "SXR", city: "Srinagar", name: "Sheikh ul-Alam International", country: "India" },
  { code: "IXB", city: "Bagdogra", name: "Bagdogra International Airport", country: "India" },
  { code: "BBI", city: "Bhubaneswar", name: "Biju Patnaik International", country: "India" },
  { code: "IDR", city: "Indore", name: "Devi Ahilya Bai Holkar Airport", country: "India" },
  { code: "NAG", city: "Nagpur", name: "Dr. Babasaheb Ambedkar International", country: "India" },

  // International Key Hubs
  { code: "DXB", city: "Dubai", name: "Dubai International Airport", country: "United Arab Emirates" },
  { code: "SIN", city: "Singapore", name: "Singapore Changi Airport", country: "Singapore" },
  { code: "LHR", city: "London", name: "Heathrow Airport", country: "United Kingdom" },
  { code: "JFK", city: "New York", name: "John F. Kennedy International", country: "United States" },
  { code: "EWR", city: "Newark", name: "Newark Liberty International", country: "United States" },
  { code: "SFO", city: "San Francisco", name: "San Francisco International", country: "United States" },
  { code: "ORD", city: "Chicago", name: "O'Hare International", country: "United States" },
  { code: "LAX", city: "Los Angeles", name: "Los Angeles International", country: "United States" },
  { code: "SEA", city: "Seattle", name: "Seattle-Tacoma International", country: "United States" },
  { code: "BOS", city: "Boston", name: "Logan International", country: "United States" },
  { code: "MIA", city: "Miami", name: "Miami International", country: "United States" },
  { code: "LIS", city: "Lisbon", name: "Humberto Delgado Airport", country: "Portugal" },
  { code: "CDG", city: "Paris", name: "Charles de Gaulle Airport", country: "France" },
  { code: "FRA", city: "Frankfurt", name: "Frankfurt Airport", country: "Germany" },
  { code: "AMS", city: "Amsterdam", name: "Schiphol Airport", country: "Netherlands" },
  { code: "DUB", city: "Dublin", name: "Dublin Airport", country: "Ireland" },
  { code: "NRT", city: "Tokyo", name: "Narita International", country: "Japan" },
  { code: "SYD", city: "Sydney", name: "Sydney Kingsford Smith", country: "Australia" },
  { code: "CHA", city: "Chattanooga", name: "Chattanooga Metropolitan", country: "United States" },
];

export function getAirportByCode(code: string | null | undefined): Airport | null {
  if (!code) {
    return null;
  }

  const normalized = code.trim().toUpperCase();
  const match = sampleAirports.find((airport) => airport.code === normalized);
  if (match) return match;

  // Gracefully generate a valid Airport entity for any 3-letter IATA code from live search suggestions
  if (normalized.length === 3 && /^[A-Z]{3}$/.test(normalized)) {
    return {
      code: normalized,
      city: normalized,
      name: `${normalized} Airport`,
      country: "International",
    };
  }

  return null;
}
