import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/** One-off reverse lookup for a user-approved device location. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
    }

    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', latitude.toFixed(6));
    url.searchParams.set('lon', longitude.toFixed(6));
    url.searchParams.set('zoom', '16');
    url.searchParams.set('addressdetails', '1');

    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'VoiceTrip/0.1 (https://voicetrip-plum.vercel.app)',
        'Accept': 'application/json',
        'Referer': 'https://voicetrip-plum.vercel.app/',
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(7000),
    });
    if (!upstream.ok) return NextResponse.json({ error: 'Address lookup is temporarily unavailable.' }, { status: 502 });

    const data = await upstream.json();
    const address = data.address ?? {};
    const area = address.neighbourhood ?? address.suburb ?? address.quarter ?? address.residential ?? address.village ?? address.town ?? address.city_district;
    const city = address.city ?? address.town ?? address.village ?? address.municipality ?? address.county;
    const state = address.state;
    const concise = [area, city, state].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(', ');
    const label = concise || data.display_name || 'Current location';
    return NextResponse.json({ label, displayName: data.display_name ?? label, attribution: '© OpenStreetMap contributors' }, {
      headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
    });
  } catch (error) {
    console.error('VoiceTrip reverse-geocoding error:', error);
    return NextResponse.json({ error: 'Could not resolve the address for this location.' }, { status: 500 });
  }
}
