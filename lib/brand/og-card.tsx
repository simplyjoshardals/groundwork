import type { ReactElement } from "react";
import { OG_COLORS } from "./og";

const C = OG_COLORS;

const SERIF = "Newsreader";
const SANS = "Instrument Sans";
const MONO = "Geist Mono";

type Mark = "highlight" | "chip";
type Segment = string | { text: string; mark: Mark };

/**
 * One line of text, laid out by hand. The Satori inside Next needs
 * `display: flex` on any element with more than one child, so text cannot wrap
 * around an inline highlight. The fonts are bundled, so their metrics are fixed
 * and each line break below was chosen once and stays put.
 */
function Line({ segments }: { segments: Segment[] }): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", whiteSpace: "pre" }}>
      {segments.map((segment, index) => {
        if (typeof segment === "string") {
          return <span key={index}>{segment}</span>;
        }
        if (segment.mark === "highlight") {
          return (
            <span key={index} style={{ background: C.highlight }}>
              {segment.text}
            </span>
          );
        }
        return (
          <span
            key={index}
            style={{
              marginLeft: 8,
              padding: "0 7px",
              fontFamily: MONO,
              fontSize: 16,
              borderRadius: 5,
              background: C.accentSoft,
              color: C.accent,
            }}
          >
            {segment.text}
          </span>
        );
      })}
    </div>
  );
}

/**
 * The social image, drawn like the landing hero: the wordmark with its rule,
 * the headline and one line on the left; on the right the answer card and the
 * page its first footnote opens, with the passage highlighted, running off the
 * bottom edge like a page.
 */
export function OgCard(): ReactElement {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        background: C.bg,
        color: C.ink,
        fontFamily: SERIF,
      }}
    >
      {/* Left: wordmark, headline, line */}
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 60,
          bottom: 60,
          width: 520,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* The wordmark as `components/wordmark.tsx` draws it, scaled from 20 px to 36 px: a
            line box equal to the font's content area (`lineHeight: 1` for Newsreader), and a
            rule 1 px below it (2 px here) that is 3 px thick (5 px here). A row, so the column
            inside is as wide as the word and the rule fills it. */}
        <div style={{ display: "flex" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: 36,
                fontWeight: 600,
                letterSpacing: "-0.01em",
                lineHeight: 1,
              }}
            >
              Groundwork
            </div>
            <div
              style={{
                display: "flex",
                height: 5,
                marginTop: 2,
                background: C.accent,
              }}
            />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 80,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              lineHeight: 1.03,
            }}
          >
            Answers that show their sources.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontFamily: SANS,
              fontSize: 26,
              lineHeight: 1.4,
              color: C.muted,
            }}
          >
            Every claim links to the exact page, highlighted.
          </div>
        </div>
      </div>

      {/* Right: the answer and the page its first footnote opens */}
      <div
        style={{
          position: "absolute",
          left: 650,
          top: 60,
          width: 478,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            background: C.surface,
            border: `1px solid ${C.line}`,
            borderRadius: 20,
            padding: "24px 28px",
            boxShadow: C.shadowCard,
          }}
        >
          <div style={{ display: "flex", fontSize: 20, color: C.muted }}>
            How much annual leave do I get?
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 12,
              fontSize: 25,
              lineHeight: 1.38,
            }}
          >
            <Line segments={["Full-time employees get 26 days of paid"]} />
            <Line
              segments={[
                "annual leave in each leave year.",
                { text: "1", mark: "chip" },
              ]}
            />
          </div>
          <div
            style={{
              display: "flex",
              height: 1,
              marginTop: 18,
              background: C.line,
            }}
          />
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontFamily: MONO,
              fontSize: 15,
              color: C.muted,
            }}
          >
            1 Employee handbook, p. 3
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: 460,
            marginTop: 16,
            background: C.sunken,
            borderRadius: 24,
            padding: 22,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: 420,
              background: C.surface,
              borderRadius: 8,
              padding: "26px 28px",
              boxShadow: C.shadowPop,
            }}
          >
            <div style={{ display: "flex", fontFamily: MONO, fontSize: 15 }}>
              Employee handbook, p. 3
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 14,
                fontSize: 24,
                fontWeight: 600,
              }}
            >
              3. Annual leave
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 10,
                fontSize: 22,
                lineHeight: 1.5,
              }}
            >
              <Line
                segments={[
                  "Full-time employees receive ",
                  { text: "26 days of", mark: "highlight" },
                ]}
              />
              <Line
                segments={[
                  { text: "paid annual leave", mark: "highlight" },
                  " in each leave year. The",
                ]}
              />
              <Line segments={["leave year runs from 1 April to 31"]} />
              <Line segments={["March. Part-time employees receive a"]} />
              <Line segments={["pro-rata entitlement. Up to 5 days of"]} />
              <Line segments={["unused leave can be carried over into the"]} />
              <Line segments={["next leave year."]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
