import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { destination, date, travelers } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const today = new Date().toISOString().split("T")[0];
    const dayOfWeek = new Date(date || today).toLocaleDateString("en-US", { weekday: "long" });

    const systemPrompt = `You are a travel crowd prediction AI for Indian destinations. Given a destination, date, and traveler count, predict crowd levels and provide actionable advice.

You MUST respond with valid JSON only, no markdown, no extra text. Use this exact structure:
{
  "crowd_level": "low" | "medium" | "high",
  "crowd_percentage": <number 0-100>,
  "wait_time_minutes": <number>,
  "best_time": "<time range string>",
  "festival_alert": "<string or null>",
  "tips": ["<tip1>", "<tip2>", "<tip3>"],
  "weather_summary": "<short weather description>",
  "temperature_celsius": <number>,
  "danger_alert": "<string or null>"
}`;

    const userPrompt = `Destination: ${destination || "Unknown"}
Date: ${date || today} (${dayOfWeek})
Travelers: ${travelers || 1}

Predict the crowd level, wait times, best visiting time, any festival alerts, travel tips, and weather for this destination on this date.`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Parse JSON from response, handling potential markdown wrapping
    let prediction;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      prediction = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(content);
    } catch {
      console.error("Failed to parse AI response:", content);
      prediction = {
        crowd_level: "medium",
        crowd_percentage: 50,
        wait_time_minutes: 30,
        best_time: "6:00 AM – 8:00 AM",
        festival_alert: null,
        tips: ["Arrive early for shorter queues", "Carry water and snacks", "Check local guidelines"],
        weather_summary: "Pleasant weather expected",
        temperature_celsius: 28,
        danger_alert: null,
      };
    }

    return new Response(JSON.stringify(prediction), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("crowd-predict error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
