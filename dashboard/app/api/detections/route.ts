const BACKEND_URL = "http://localhost:8000/detections";

export async function GET() {
  try {
    const res = await fetch(BACKEND_URL, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Backend returned status ${res.status}` }),
        { status: 502 },
      );
    }

    const data = await res.json();
    return Response.json(data);
  } catch (error) {
    return new Response(JSON.stringify({ error: "Failed to reach backend" }), { status: 502 });
  }
}
