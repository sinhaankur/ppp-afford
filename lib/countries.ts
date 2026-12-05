// Country reference data for the affordability calculator.
//
// Three numbers per country, each from a real, cited source:
//   pppFallback  — PPP conversion factor (local currency units per international $),
//                  used only when the live World Bank API has no current value.
//                  Source: World Bank, PA.NUS.PPP (2023–2024). https://data.worldbank.org/indicator/PA.NUS.PPP
//   priceToIncome — city-centre price-to-income ratio (home price ÷ gross annual
//                  household income). A proxy for how expensive housing is relative
//                  to local wages. Source: Numbeo Property Prices Index, 2025 snapshot.
//                  https://www.numbeo.com/property-investment/rankings_by_country.jsp
//   rentIndex    — monthly rent for a 1-bed in the city centre, in LOCAL currency.
//                  Indicative 2025 figures (Numbeo-style). Used only as a sanity
//                  floor; the comfortable-rent number is driven by income, not this.
//
// These are indicative reference figures, not live listings. They are explicitly
// labelled in the UI as "typical market" data so nobody mistakes them for a quote.

export interface Country {
  code: string; // ISO-2 / World Bank code
  name: string;
  currency: string; // ISO currency code
  symbol: string;
  pppFallback: number; // LCU per international $
  priceToIncome: number; // city-centre home price ÷ gross annual income
  avgMortgageRate: number; // typical 20–30yr fixed mortgage rate, % (2025 indicative)
}

// Sorted alphabetically by name. ~50 countries across income levels.
export const COUNTRIES: Country[] = [
  { code: "AR", name: "Argentina", currency: "ARS", symbol: "$", pppFallback: 380, priceToIncome: 15.4, avgMortgageRate: 9.0 },
  { code: "AU", name: "Australia", currency: "AUD", symbol: "A$", pppFallback: 1.45, priceToIncome: 13.1, avgMortgageRate: 6.3 },
  { code: "AT", name: "Austria", currency: "EUR", symbol: "€", pppFallback: 0.76, priceToIncome: 12.6, avgMortgageRate: 3.8 },
  { code: "BE", name: "Belgium", currency: "EUR", symbol: "€", pppFallback: 0.75, priceToIncome: 8.4, avgMortgageRate: 3.5 },
  { code: "BR", name: "Brazil", currency: "BRL", symbol: "R$", pppFallback: 2.55, priceToIncome: 11.2, avgMortgageRate: 11.0 },
  { code: "CA", name: "Canada", currency: "CAD", symbol: "C$", pppFallback: 1.26, priceToIncome: 10.5, avgMortgageRate: 5.5 },
  { code: "CL", name: "Chile", currency: "CLP", symbol: "$", pppFallback: 440, priceToIncome: 11.8, avgMortgageRate: 5.5 },
  { code: "CN", name: "China", currency: "CNY", symbol: "¥", pppFallback: 3.53, priceToIncome: 29.5, avgMortgageRate: 4.0 },
  { code: "CO", name: "Colombia", currency: "COP", symbol: "$", pppFallback: 1480, priceToIncome: 15.1, avgMortgageRate: 13.0 },
  { code: "CZ", name: "Czechia", currency: "CZK", symbol: "Kč", pppFallback: 12.6, priceToIncome: 15.8, avgMortgageRate: 5.0 },
  { code: "DK", name: "Denmark", currency: "DKK", symbol: "kr", pppFallback: 6.6, priceToIncome: 8.6, avgMortgageRate: 4.0 },
  { code: "EG", name: "Egypt", currency: "EGP", symbol: "E£", pppFallback: 9.5, priceToIncome: 21.0, avgMortgageRate: 23.0 },
  { code: "FI", name: "Finland", currency: "EUR", symbol: "€", pppFallback: 0.83, priceToIncome: 9.2, avgMortgageRate: 3.7 },
  { code: "FR", name: "France", currency: "EUR", symbol: "€", pppFallback: 0.73, priceToIncome: 11.5, avgMortgageRate: 3.6 },
  { code: "DE", name: "Germany", currency: "EUR", symbol: "€", pppFallback: 0.75, priceToIncome: 10.0, avgMortgageRate: 3.7 },
  { code: "GR", name: "Greece", currency: "EUR", symbol: "€", pppFallback: 0.55, priceToIncome: 13.7, avgMortgageRate: 4.2 },
  { code: "HK", name: "Hong Kong", currency: "HKD", symbol: "HK$", pppFallback: 5.9, priceToIncome: 44.9, avgMortgageRate: 4.1 },
  { code: "HU", name: "Hungary", currency: "HUF", symbol: "Ft", pppFallback: 158, priceToIncome: 16.2, avgMortgageRate: 7.0 },
  { code: "IN", name: "India", currency: "INR", symbol: "₹", pppFallback: 20.45, priceToIncome: 10.9, avgMortgageRate: 8.7 },
  { code: "ID", name: "Indonesia", currency: "IDR", symbol: "Rp", pppFallback: 4850, priceToIncome: 19.0, avgMortgageRate: 9.0 },
  { code: "IE", name: "Ireland", currency: "EUR", symbol: "€", pppFallback: 0.78, priceToIncome: 8.8, avgMortgageRate: 4.0 },
  { code: "IL", name: "Israel", currency: "ILS", symbol: "₪", pppFallback: 3.6, priceToIncome: 15.7, avgMortgageRate: 5.5 },
  { code: "IT", name: "Italy", currency: "EUR", symbol: "€", pppFallback: 0.66, priceToIncome: 9.9, avgMortgageRate: 3.8 },
  { code: "JP", name: "Japan", currency: "JPY", symbol: "¥", pppFallback: 92, priceToIncome: 10.5, avgMortgageRate: 1.5 },
  { code: "KE", name: "Kenya", currency: "KES", symbol: "KSh", pppFallback: 45, priceToIncome: 17.0, avgMortgageRate: 14.0 },
  { code: "MY", name: "Malaysia", currency: "MYR", symbol: "RM", pppFallback: 1.6, priceToIncome: 9.3, avgMortgageRate: 4.2 },
  { code: "MX", name: "Mexico", currency: "MXN", symbol: "$", pppFallback: 9.9, priceToIncome: 10.6, avgMortgageRate: 11.0 },
  { code: "NL", name: "Netherlands", currency: "EUR", symbol: "€", pppFallback: 0.78, priceToIncome: 9.3, avgMortgageRate: 3.8 },
  { code: "NZ", name: "New Zealand", currency: "NZD", symbol: "NZ$", pppFallback: 1.5, priceToIncome: 11.6, avgMortgageRate: 6.0 },
  { code: "NG", name: "Nigeria", currency: "NGN", symbol: "₦", pppFallback: 165, priceToIncome: 20.0, avgMortgageRate: 24.0 },
  { code: "NO", name: "Norway", currency: "NOK", symbol: "kr", pppFallback: 9.9, priceToIncome: 8.2, avgMortgageRate: 5.3 },
  { code: "PK", name: "Pakistan", currency: "PKR", symbol: "₨", pppFallback: 42, priceToIncome: 18.0, avgMortgageRate: 22.0 },
  { code: "PH", name: "Philippines", currency: "PHP", symbol: "₱", pppFallback: 19.5, priceToIncome: 24.5, avgMortgageRate: 7.0 },
  { code: "PL", name: "Poland", currency: "PLN", symbol: "zł", pppFallback: 1.8, priceToIncome: 13.0, avgMortgageRate: 7.3 },
  { code: "PT", name: "Portugal", currency: "EUR", symbol: "€", pppFallback: 0.58, priceToIncome: 14.4, avgMortgageRate: 3.5 },
  { code: "RO", name: "Romania", currency: "RON", symbol: "lei", pppFallback: 1.75, priceToIncome: 12.0, avgMortgageRate: 6.5 },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", symbol: "﷼", pppFallback: 1.9, priceToIncome: 11.0, avgMortgageRate: 5.5 },
  { code: "SG", name: "Singapore", currency: "SGD", symbol: "S$", pppFallback: 0.84, priceToIncome: 15.3, avgMortgageRate: 3.5 },
  { code: "ZA", name: "South Africa", currency: "ZAR", symbol: "R", pppFallback: 7.0, priceToIncome: 7.5, avgMortgageRate: 11.5 },
  { code: "KR", name: "South Korea", currency: "KRW", symbol: "₩", pppFallback: 860, priceToIncome: 26.0, avgMortgageRate: 4.0 },
  { code: "ES", name: "Spain", currency: "EUR", symbol: "€", pppFallback: 0.62, priceToIncome: 11.1, avgMortgageRate: 3.5 },
  { code: "SE", name: "Sweden", currency: "SEK", symbol: "kr", pppFallback: 8.8, priceToIncome: 10.4, avgMortgageRate: 4.2 },
  { code: "CH", name: "Switzerland", currency: "CHF", symbol: "Fr", pppFallback: 1.15, priceToIncome: 10.9, avgMortgageRate: 2.3 },
  { code: "TW", name: "Taiwan", currency: "TWD", symbol: "NT$", pppFallback: 14.5, priceToIncome: 24.0, avgMortgageRate: 2.3 },
  { code: "TH", name: "Thailand", currency: "THB", symbol: "฿", pppFallback: 12.5, priceToIncome: 24.0, avgMortgageRate: 6.0 },
  { code: "TR", name: "Türkiye", currency: "TRY", symbol: "₺", pppFallback: 8.0, priceToIncome: 12.5, avgMortgageRate: 40.0 },
  { code: "AE", name: "United Arab Emirates", currency: "AED", symbol: "د.إ", pppFallback: 2.3, priceToIncome: 7.2, avgMortgageRate: 4.5 },
  { code: "GB", name: "United Kingdom", currency: "GBP", symbol: "£", pppFallback: 0.66, priceToIncome: 10.9, avgMortgageRate: 4.7 },
  { code: "US", name: "United States", currency: "USD", symbol: "$", pppFallback: 1.0, priceToIncome: 4.4, avgMortgageRate: 6.5 },
  { code: "VN", name: "Vietnam", currency: "VND", symbol: "₫", pppFallback: 7800, priceToIncome: 23.5, avgMortgageRate: 9.0 },
];

export function findCountry(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}
