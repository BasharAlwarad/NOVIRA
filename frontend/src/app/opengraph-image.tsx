import { ImageResponse } from 'next/og';

// The preview image shown when a NOVIRA link is shared (WhatsApp, Facebook,
// LinkedIn…). Plain brand card — same dark slate + emerald as the site nav.
export const alt = 'NOVIRA — study and work guidance in Germany';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#0f172a',
          color: 'white',
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 12, color: '#34d399', fontWeight: 700 }}>NOVIRA</div>
        <div style={{ marginTop: 24, fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>
          Find your path to Germany
        </div>
        <div style={{ marginTop: 28, fontSize: 32, color: '#cbd5e1' }}>
          Free assessment · Real Ausbildung and university matches · Application help
        </div>
      </div>
    ),
    size,
  );
}
