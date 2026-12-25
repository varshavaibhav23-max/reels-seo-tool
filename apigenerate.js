export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST requests allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server configuration error: API key missing.' });
  }

  try {
    const { name, price, category, store, langStyle, scriptLength, cta, base64Image, imageMimeType } = req.body;

    if (!name && !base64Image) {
      return res.status(400).json({ error: 'Product name ya photo zaroori hai.' });
    }

    const prompt = `You are a viral social media SEO expert and short-video scriptwriter for Indian Instagram Reels and YouTube Shorts product reviews.
Analyze the attached product image (if provided) and the details below to create content in ${langStyle || 'Hinglish'}:
- Product Name: ${name || 'Identify clearly from the uploaded image (color, style, fabric/material)'}
- Store/Platform: ${store || 'Meesho'}
- Category: ${category || 'Fashion / Utility'}
- Price: ${price ? '₹' + price : 'Budget friendly'}
- Call To Action: ${cta || "Comment 'LINK' for direct link!"}
- Video Script Duration: ${scriptLength || '15-20 seconds'}

Rules for the video script:
- Do NOT include any product code or SKU numbers.
- Format cleanly with labels: HOOK (0-3 sec), BODY (key look/quality/price highlights), and CTA (closing line directing to comment/DM).
- Keep it natural, conversational, and easy to speak aloud.

Return ONLY valid JSON with these exact keys (no markdown backticks):
{
  "script": "A catchy short video script with HOOK, BODY, and CTA",
  "titles": "3 catchy, numbered viral titles with emojis",
  "description": "An engaging SEO-friendly description including the CTA and bullet highlights",
  "tags": "15 comma-separated YouTube SEO tags",
  "hashtags": "12-15 trending space-separated hashtags"
}`;

    const parts = [{ text: prompt }];
    if (base64Image && imageMimeType) {
      parts.push({
        inline_data: {
          mime_type: imageMimeType,
          data: base64Image
        }
      });
    }

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const data = await apiRes.json();
    if (!apiRes.ok) {
      return res.status(apiRes.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
