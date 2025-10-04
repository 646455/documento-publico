import { TavilySearchAPIResponse } from './types';

export async function searchTavily(query: string): Promise<TavilySearchAPIResponse> {
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.TAVILY_API_KEY}`
    },
    body: JSON.stringify({
      query: query,
      search_depth: "advanced",
      include_domains: ["rama judicial.gov.co", "procuraduria.gov.co", "contraloria.gov.co"],
      max_results: 5
    })
  });

  if (!response.ok) {
    throw new Error(`Tavily API error: ${response.statusText}`);
  }

  return response.json();
}