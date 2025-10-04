export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface TavilySearchAPIResponse {
  results: TavilySearchResult[];
  query: string;
}