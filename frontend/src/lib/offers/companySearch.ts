// « Chercher sur le site de [entreprise] » : une recherche du titre et de l'entreprise, entre guillemets.
export const companySearchUrl = (title: string, company: string) =>
  `https://www.google.com/search?${new URLSearchParams({ q: `"${title}" "${company}"` })}`;
