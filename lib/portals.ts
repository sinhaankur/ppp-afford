// Real-estate portal link-outs — country-aware.
//
// We deliberately LINK OUT (new tab) instead of embedding. Portals like HouseSigma,
// Zillow, Redfin, Rightmove and Zoopla block framing (X-Frame-Options /
// frame-ancestors) and gate data behind a login, and their terms forbid embedding.
// So the honest pattern is: run the math here, then send you to the real site to
// verify the actual listing. This app stays self-contained and static-export-safe.
//
// These are entry/search URLs, not deep links to a specific listing (we don't have
// an MLS feed). They drop you on the right portal, scoped to the country where we can.

export interface Portal {
  name: string;
  url: string;
  note: string;
}

const GOOGLE = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

/**
 * Portals to offer for a given country. Falls back to a Google "homes for sale"
 * search anywhere we don't have a named portal.
 */
export function portalsFor(countryCode: string, countryName: string): Portal[] {
  switch (countryCode) {
    case "CA":
      return [
        {
          name: "HouseSigma",
          url: "https://housesigma.com/",
          note: "Free sold prices & estimates on a free account.",
        },
        {
          name: "Realtor.ca",
          url: "https://www.realtor.ca/",
          note: "The national MLS listings site.",
        },
      ];
    case "US":
      return [
        { name: "Zillow", url: "https://www.zillow.com/", note: "Listings + Zestimate values." },
        { name: "Redfin", url: "https://www.redfin.com/", note: "Listings + sold history." },
      ];
    case "GB":
      return [
        { name: "Rightmove", url: "https://www.rightmove.co.uk/", note: "The largest UK listings site." },
        { name: "Zoopla", url: "https://www.zoopla.co.uk/", note: "Listings + sold-price history." },
      ];
    case "AU":
      return [
        { name: "realestate.com.au", url: "https://www.realestate.com.au/", note: "Australia's main portal." },
        { name: "Domain", url: "https://www.domain.com.au/", note: "Listings + suburb data." },
      ];
    case "IN":
      return [
        { name: "99acres", url: "https://www.99acres.com/", note: "Major India listings portal." },
        { name: "MagicBricks", url: "https://www.magicbricks.com/", note: "Listings + price trends." },
      ];
    case "NZ":
      return [{ name: "realestate.co.nz", url: "https://www.realestate.co.nz/", note: "NZ's main portal." }];
    case "SG":
      return [{ name: "PropertyGuru", url: "https://www.propertyguru.com.sg/", note: "Singapore listings." }];
    case "IE":
      return [{ name: "Daft.ie", url: "https://www.daft.ie/", note: "Ireland's main portal." }];
    case "DE":
      return [{ name: "ImmoScout24", url: "https://www.immobilienscout24.de/", note: "Germany's main portal." }];
    case "FR":
      return [{ name: "SeLoger", url: "https://www.seloger.com/", note: "France listings." }];
    case "ES":
      return [{ name: "Idealista", url: "https://www.idealista.com/", note: "Spain + southern Europe." }];
    case "NL":
      return [{ name: "Funda", url: "https://www.funda.nl/", note: "Netherlands' main portal." }];
    case "AE":
      return [{ name: "Bayut", url: "https://www.bayut.com/", note: "UAE listings." }];
    default:
      return [
        {
          name: "Search listings",
          url: GOOGLE(`homes for sale in ${countryName}`),
          note: "We don't have a named portal here — this searches the web.",
        },
      ];
  }
}
