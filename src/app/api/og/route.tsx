import { ImageResponse } from "next/og";

export const runtime = "nodejs";

const WIDTH = 1200;
const HEIGHT = 630;
const DEFAULT_GOAL = "今年こそ、ちょっと面白い自分になる";
const APP_TITLE = "今年の目標、勝手に決めちゃうメーカー（仮）";

function trimParam(value: string | null, maxLength: number): string {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((tag) => trimParam(tag, 14))
    .filter(Boolean)
    .slice(0, 4);
}

async function loadJapaneseFont(
  text: string,
  weight: 500 | 700
): Promise<ArrayBuffer | null> {
  try {
    const uniqueChars = Array.from(new Set(text)).join("").slice(0, 400);
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&text=${encodeURIComponent(
      uniqueChars
    )}`;

    // Satori は WOFF2 非対応のため、TTF/OTF を返す User-Agent で CSS を取得する
    const cssRes = await fetch(cssUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const urls = Array.from(
      css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)
    ).map((m) => m[1]);
    const fontUrl = urls.find((u) => !u.endsWith(".woff2"));
    if (!fontUrl) return null;

    const fontRes = await fetch(fontUrl, {
      signal: AbortSignal.timeout(4000),
    });
    if (!fontRes.ok) return null;

    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const goal = trimParam(searchParams.get("goal"), 60) || DEFAULT_GOAL;
  const sub = trimParam(searchParams.get("sub"), 85);
  const tags = parseTags(searchParams.get("tags"));
  const name = trimParam(searchParams.get("name"), 18);

  const headerBadge = "今年の目標、決定！";
  const ownerLabel = name ? `${name} の今年の目標` : "わたしの今年の目標";
  const footerTagline = "#今年の目標メーカー";

  const allText = [
    headerBadge,
    ownerLabel,
    goal,
    sub,
    ...tags.map((t) => `#${t}`),
    APP_TITLE,
    footerTagline,
    "・",
  ].join("");

  const [boldFont, mediumFont] = await Promise.all([
    loadJapaneseFont(allText, 700),
    loadJapaneseFont(allText, 500),
  ]);

  const fonts: {
    name: string;
    data: ArrayBuffer;
    style: "normal";
    weight: 500 | 700;
  }[] = [];

  if (boldFont) {
    fonts.push({
      name: "Noto Sans JP",
      data: boldFont,
      style: "normal",
      weight: 700,
    });
  }
  if (mediumFont) {
    fonts.push({
      name: "Noto Sans JP",
      data: mediumFont,
      style: "normal",
      weight: 500,
    });
  }

  const titleFontSize = goal.length > 34 ? 42 : goal.length > 22 ? 50 : 58;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background:
            "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 48%, #FEE2E2 100%)",
          padding: "36px",
          fontFamily: '"Noto Sans JP", sans-serif',
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#FFFFFF",
            borderRadius: "32px",
            border: "4px solid #FB923C",
            boxShadow: "0 20px 50px rgba(234, 88, 12, 0.14)",
            padding: "44px 56px",
          }}
        >
          {/* Top bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#EA580C",
                color: "#FFFFFF",
                fontSize: "24px",
                fontWeight: 700,
                padding: "10px 26px",
                borderRadius: "999px",
              }}
            >
              {headerBadge}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                fontWeight: 500,
                color: "#9A3412",
              }}
            >
              {ownerLabel}
            </div>
          </div>

          {/* Center Goal */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flexGrow: 1,
              paddingTop: "16px",
              paddingBottom: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: `${titleFontSize}px`,
                fontWeight: 700,
                lineHeight: 1.35,
                color: "#1C1917",
                letterSpacing: "-0.01em",
              }}
            >
              {goal}
            </div>

            {sub ? (
              <div
                style={{
                  display: "flex",
                  marginTop: "20px",
                  padding: "14px 22px",
                  backgroundColor: "#FFF7ED",
                  borderLeft: "6px solid #FB923C",
                  borderRadius: "12px",
                  fontSize: "24px",
                  fontWeight: 500,
                  lineHeight: 1.45,
                  color: "#57534E",
                }}
              >
                {sub}
              </div>
            ) : null}
          </div>

          {/* Bottom bar: Tags + Brand */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              width: "100%",
              borderTop: "2px solid #F5F5F4",
              paddingTop: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                maxWidth: "68%",
              }}
            >
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <div
                    key={tag}
                    style={{
                      display: "flex",
                      backgroundColor: "#FFEDD5",
                      color: "#C2410C",
                      fontSize: "20px",
                      fontWeight: 700,
                      padding: "6px 16px",
                      borderRadius: "999px",
                    }}
                  >
                    #{tag}
                  </div>
                ))
              ) : (
                <div
                  style={{
                    display: "flex",
                    backgroundColor: "#FFEDD5",
                    color: "#C2410C",
                    fontSize: "20px",
                    fontWeight: 700,
                    padding: "6px 16px",
                    borderRadius: "999px",
                  }}
                >
                  #おまかせ生成
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#78716C",
                }}
              >
                {APP_TITLE}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "18px",
                  fontWeight: 500,
                  color: "#EA580C",
                  marginTop: "4px",
                }}
              >
                {footerTagline}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      ...(fonts.length > 0 ? { fonts } : {}),
    }
  );
}
