import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { destination, check_in, check_out, guests } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `You are an expert travel assistant for India. Find accommodation options for:
- Destination: ${destination}
- Check-in: ${check_in || "flexible"}
- Check-out: ${check_out || "flexible"}
- Guests: ${guests || 2}

Return ONLY a valid JSON object with this exact structure, no markdown:
{
  "stays": [
    {
      "name": "Hotel/Dharamshala name",
      "type": "Hotel|Dharamshala|Guest House|Lodge",
      "price_per_night_inr": 1200,
      "capacity": 4,
      "amenities": ["WiFi", "Breakfast", "Parking", "AC", "Hot Water"],
      "star_rating": 3,
      "scam_warning": null,
      "description": "Brief 1-2 sentence description"
    }
  ]
}

Provide 5-7 realistic options ranging from budget to mid-range. Include dharamshalas for pilgrimage destinations. Add scam_warning for any known issues. Prices should be realistic for the destination in INR.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiData = await response.json();
    let content = aiData.choices?.[0]?.message?.content || "{}";
    content = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(content);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("find-stays error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error", stays: [] }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
