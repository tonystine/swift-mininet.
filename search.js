// Vercel serverless function: keeps the Tavily API key on the server.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST for search requests." });
  }

  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Search is not configured yet. Add TAVILY_API_KEY in Vercel Project Settings → Environment Variables, then redeploy."
    });
  }

  const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
  if (!query || query.length > 240) {
    return res.status(400).json({ error: "Enter a search phrase up to 240 characters." });
  }

  try {
    const upstream = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        topic: "general",
        max_results: 8,
        chunks_per_source: 2,
        include_answer: false,
        include_raw_content: false,
        include_images: false,
        safe_search: true
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status === 429 ? 429 : 502).json({
        error: data?.detail?.error || "The search provider could not complete this request."
      });
    }

    const results = (data.results || []).map(item => ({
      title: String(item.title || "Untitled result").slice(0, 240),
      url: String(item.url || ""),
      content: String(item.content || "").slice(0, 1800),
      score: Number(item.score || 0),
      published_date: item.published_date || null
    })).filter(item => /^https?:\/\//i.test(item.url));

    return res.status(200).json({
      query,
      results,
      answer: typeof data.answer === "string" ? data.answer.slice(0, 3000) : null
    });
  } catch (error) {
    return res.status(502).json({ error: "Could not reach the search provider. Try again later." });
  }
};
