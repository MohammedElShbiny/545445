export interface SerperResult {
  title: string;
  link: string;
  snippet: string;
}

export async function searchFood(query: string, lang: string = 'en'): Promise<SerperResult[]> {
  const apiKey = (import.meta as any).env.VITE_SERPER_API_KEY || "83e2b70ddfc4618ad5f20bc979e0d16fc648c65b";
  
  // Specific references from user images
  const arSites = "site:webteb.com OR site:supermama.me OR site:dailymedicalinfo.com OR site:mawdoo3.com OR site:thaqafnafsak.com OR site:qallwdall.com";
  const enSites = "site:nutritionix.com OR site:fdc.nal.usda.gov OR site:myfitnesspal.com OR site:carbmanager.com";
  
  const siteFilter = lang === 'ar' ? arSites : enSites;
  
  try {
    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: `${query} ${siteFilter} nutritional facts carbohydrates`,
        num: 4, // Reduced number of results for faster response
        gl: lang === 'ar' ? "eg" : "us", // Localize search for speed/relevance
        hl: lang, // Set interface language
      }),
    });

    const data = await response.json();
    
    if (data.organic) {
      return data.organic.map((item: any) => ({
        title: item.title,
        link: item.link,
        snippet: item.snippet,
      }));
    }
    
    return [];
  } catch (error) {
    console.error("Serper Search Error:", error);
    return [];
  }
}
