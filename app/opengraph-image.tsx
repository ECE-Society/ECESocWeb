import { ImageResponse } from 'next/og';

export const alt = 'ECE Society | BIT Mesra';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '64px 72px',
                    backgroundColor: '#080808',
                    backgroundImage:
                        'radial-gradient(circle at 82% 18%, rgba(45, 212, 191, 0.22), transparent 45%), radial-gradient(circle at 14% 88%, rgba(45, 212, 191, 0.12), transparent 40%)',
                    color: '#ffffff',
                    fontFamily: 'sans-serif',
                    border: '2px solid rgba(45, 212, 191, 0.25)',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        fontSize: 22,
                        fontWeight: 700,
                        letterSpacing: '0.24em',
                        textTransform: 'uppercase',
                        color: '#2DD4BF',
                    }}
                >
                    <div
                        style={{
                            width: 14,
                            height: 14,
                            borderRadius: 999,
                            backgroundColor: '#2DD4BF',
                        }}
                    />
                    <span>BIT Mesra • Ranchi</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div
                        style={{
                            fontSize: 82,
                            fontWeight: 900,
                            letterSpacing: '-0.04em',
                            lineHeight: 1.0,
                            display: 'flex',
                            gap: '18px',
                        }}
                    >
                        <span>ECE</span>
                        <span style={{ color: '#2DD4BF' }}>SOCIETY</span>
                    </div>
                    <div
                        style={{
                            fontSize: 30,
                            lineHeight: 1.35,
                            color: '#d4d4d8',
                            maxWidth: 920,
                        }}
                    >
                        Departmental Society of Electronics &amp; Communication Engineering — Workshops, Hackathons, Friday Facts &amp; Hardware Innovation.
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid rgba(255,255,255,0.14)',
                        paddingTop: '24px',
                        fontSize: 22,
                        color: '#a1a1aa',
                    }}
                >
                    <span>www.ecesocbitm.in</span>
                    <span style={{ color: '#2DD4BF', fontWeight: 700 }}>
                        Events • Technical Blogs • Alumni • Team
                    </span>
                </div>
            </div>
        ),
        { ...size }
    );
}
