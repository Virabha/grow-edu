"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import type {
  CertificateDesign,
  CrestStyle,
  SealStyle,
} from "../types";
import { SAMPLE_VALUES, fillPlaceholders } from "../types";

const BASE_W = 1000;

function useScaleToFit(baseWidth: number) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const node = outer.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setScale(width / baseWidth);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [baseWidth]);

  return { outer, scale };
}

function Crest({
  style,
  colour,
  monogram,
}: {
  style: CrestStyle;
  colour: string;
  monogram: string;
}) {
  if (style === "NONE") return null;
  const s = 54;

  return (
    <svg width={s} height={s + 8} viewBox="0 0 54 62" aria-hidden="true">
      {style === "SHIELD" && (
        <>
          <path
            d="M9 8 H45 V32 Q45 46 27 54 Q9 46 9 32 Z"
            fill="none"
            stroke={colour}
            strokeWidth="2.4"
          />
          <line x1="16" y1="24" x2="38" y2="24" stroke={colour} strokeWidth="2" />
        </>
      )}
      {style === "LAUREL" && (
        <>
          <circle cx="27" cy="29" r="20" fill="none" stroke={colour} strokeWidth="2" />
          {Array.from({ length: 9 }).map((_, i) => {
            const a = Math.PI * 0.35 + (i / 9) * Math.PI * 1.3;
            return (
              <g key={i}>
                <ellipse
                  cx={27 + Math.cos(a) * 20}
                  cy={29 + Math.sin(a) * 20}
                  rx="4"
                  ry="2.2"
                  fill={colour}
                />
                <ellipse
                  cx={27 - Math.cos(a) * 20}
                  cy={29 + Math.sin(a) * 20}
                  rx="4"
                  ry="2.2"
                  fill={colour}
                />
              </g>
            );
          })}
        </>
      )}
      {style === "COLUMN" && (
        <>
          <rect x="13" y="9" width="28" height="5" fill={colour} />
          <rect x="13" y="44" width="28" height="5" fill={colour} />
          {[-9, 0, 9].map((dx) => (
            <rect key={dx} x={27 + dx - 2} y="16" width="4" height="26" fill={colour} />
          ))}
        </>
      )}
      {style === "OPEN_BOOK" && (
        <path
          d="M7 20 Q27 13 27 22 Q27 13 47 20 V44 Q27 37 27 46 Q27 37 7 44 Z"
          fill="none"
          stroke={colour}
          strokeWidth="2.2"
        />
      )}
      {style === "TORCH" && (
        <>
          <rect x="24.5" y="26" width="5" height="22" fill={colour} />
          <rect x="17" y="47" width="20" height="4" fill={colour} />
          <path d="M27 6 Q38 20 27 28 Q16 20 27 6 Z" fill={colour} />
        </>
      )}
      {style === "MONOGRAM" && (
        <>
          <circle cx="27" cy="29" r="20" fill="none" stroke={colour} strokeWidth="2" />
          <text
            x="27"
            y="36"
            textAnchor="middle"
            fill={colour}
            fontSize="19"
            fontWeight="700"
            fontFamily="Helvetica, Arial, sans-serif"
          >
            {monogram.slice(0, 2).toUpperCase()}
          </text>
        </>
      )}
    </svg>
  );
}

function Seal({
  style,
  accent,
  background,
  label,
  sublabel,
}: {
  style: SealStyle;
  accent: string;
  background: string;
  label: string;
  sublabel: string;
}) {
  if (style === "NONE") return null;
  const size = 104;
  const c = size / 2;
  const r = 46;
  const onDark = style === "WAX_STAMP" || style === "STARBURST";
  const textColour = onDark ? background : accent;

  const wax = Array.from({ length: 24 }, (_, i) => {
    const a = ((i + 1) / 24) * Math.PI * 2;
    const wobble = r + (i % 2 === 0 ? 4 : -4);
    return `${c + Math.cos(a) * wobble},${c + Math.sin(a) * wobble}`;
  }).join(" ");

  const star = Array.from({ length: 32 }, (_, i) => {
    const a = ((i + 1) / 32) * Math.PI * 2;
    const radius = i % 2 === 0 ? r : r - 11;
    return `${c + Math.cos(a) * radius},${c + Math.sin(a) * radius}`;
  }).join(" ");

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {style === "GOLD_FOIL" && (
        <>
          <circle cx={c} cy={c} r={r} fill={accent} fillOpacity="0.15" />
          <circle cx={c} cy={c} r={r} fill="none" stroke={accent} strokeWidth="2.6" />
          <circle cx={c} cy={c} r={r - 7} fill="none" stroke={accent} strokeWidth="1.1" />
        </>
      )}
      {style === "EMBOSSED_RING" && (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke={accent} strokeWidth="2.6" />
          <circle cx={c} cy={c} r={r - 8} fill="none" stroke={accent} strokeWidth="1" />
          <circle cx={c} cy={c} r={r - 12} fill="none" stroke={accent} strokeWidth="1" />
        </>
      )}
      {style === "WAX_STAMP" && <polygon points={wax} fill={accent} fillOpacity="0.92" />}
      {style === "CREST_SHIELD" && (
        <path
          d={`M${c - r + 8} ${c - r + 8} H${c + r - 8} V${c + 6} Q${c + r - 8} ${c + r} ${c} ${c + r + 6} Q${c - r + 8} ${c + r} ${c - r + 8} ${c + 6} Z`}
          fill="none"
          stroke={accent}
          strokeWidth="2.4"
        />
      )}
      {style === "STARBURST" && <polygon points={star} fill={accent} fillOpacity="0.92" />}

      {label && (
        <text
          x={c}
          y={sublabel ? c - 1 : c + 4}
          textAnchor="middle"
          fill={textColour}
          fontSize="10"
          fontWeight="700"
          letterSpacing="0.5"
          fontFamily="Helvetica, Arial, sans-serif"
        >
          {label}
        </text>
      )}
      {sublabel && (
        <text
          x={c}
          y={c + 12}
          textAnchor="middle"
          fill={textColour}
          fontSize="8"
          fontFamily="Helvetica, Arial, sans-serif"
        >
          {sublabel}
        </text>
      )}
    </svg>
  );
}

function Border({
  design,
  width,
  height,
}: {
  design: CertificateDesign;
  width: number;
  height: number;
}) {
  const { style, colour } = design.border;
  const w = Math.max(1, design.border.width);
  const m = 34;

  if (style === "NONE") return null;

  const common = {
    position: "absolute" as const,
    inset: 0,
    pointerEvents: "none" as const,
  };

  if (style === "THIN_RULE") {
    return (
      <div
        style={{
          ...common,
          margin: m,
          border: `${w}px solid ${colour}`,
        }}
      />
    );
  }

  if (style === "CLASSIC_DOUBLE") {
    return (
      <>
        <div style={{ ...common, margin: m, border: `${w}px solid ${colour}` }} />
        <div
          style={{
            ...common,
            margin: m + 9,
            border: `${Math.max(1, w / 3)}px solid ${colour}`,
          }}
        />
      </>
    );
  }

  if (style === "CORNER_RULES") {
    const arm = 60;
    const t = w * 1.7;
    return (
      <svg style={common} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {(
          [
            [m, m, 1, 1],
            [width - m, m, -1, 1],
            [m, height - m, 1, -1],
            [width - m, height - m, -1, -1],
          ] as const
        ).map(([x, y, dx, dy], i) => (
          <path
            key={i}
            d={`M${x} ${y + dy * arm} L${x} ${y} L${x + dx * arm} ${y}`}
            fill="none"
            stroke={colour}
            strokeWidth={t}
          />
        ))}
      </svg>
    );
  }

  if (style === "ORNATE_FRAME") {
    const inset = m + 8;
    const arm = 30;
    return (
      <>
        <div style={{ ...common, margin: m, border: `${w}px solid ${colour}` }} />
        <div style={{ ...common, margin: inset, border: `1px solid ${colour}` }} />
        <svg style={common} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {(
            [
              [inset, inset, 1, 1],
              [width - inset, inset, -1, 1],
              [inset, height - inset, 1, -1],
              [width - inset, height - inset, -1, -1],
            ] as const
          ).map(([x, y, dx, dy], i) => (
            <g key={i}>
              <path
                d={`M${x + dx * 5} ${y + dy * arm} L${x + dx * 5} ${y + dy * 5} L${x + dx * arm} ${y + dy * 5}`}
                fill="none"
                stroke={colour}
                strokeWidth={w}
              />
              <circle cx={x + dx * 15} cy={y + dy * 15} r="3.5" fill={colour} />
            </g>
          ))}
        </svg>
      </>
    );
  }

  if (style === "RIBBON_HEADER") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 58,
            background: colour,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 58,
            left: 0,
            right: 0,
            height: 5,
            background: colour,
            opacity: 0.45,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 80,
            left: m,
            right: m,
            bottom: m,
            border: `${w}px solid ${colour}`,
            pointerEvents: "none",
          }}
        />
      </>
    );
  }

  if (style === "GUILLOCHE") {
    const lines = [];
    for (let offset = -height; offset < width + height; offset += 10) {
      lines.push(
        <line
          key={offset}
          x1={offset}
          y1={m}
          x2={offset + height}
          y2={height - m}
          stroke={colour}
          strokeWidth="0.4"
          strokeOpacity="0.5"
        />,
      );
    }
    return (
      <>
        <svg style={common} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          <defs>
            <clipPath id="guilloche-clip">
              <rect x={m} y={m} width={width - m * 2} height={height - m * 2} />
            </clipPath>
          </defs>
          <rect
            x={m}
            y={m}
            width={width - m * 2}
            height={height - m * 2}
            fill="none"
            stroke={colour}
            strokeWidth={w}
          />
          <g clipPath="url(#guilloche-clip)">{lines}</g>
          <rect
            x={m + 15}
            y={m + 15}
            width={width - (m + 15) * 2}
            height={height - (m + 15) * 2}
            fill={design.palette.background}
            stroke={colour}
            strokeWidth="1"
          />
        </svg>
      </>
    );
  }

  if (style === "DECO_STEP") {
    return (
      <>
        {[m, m + 7, m + 15].map((inset) => (
          <div
            key={inset}
            style={{ ...common, margin: inset, border: `${w}px solid ${colour}` }}
          />
        ))}
        <svg style={common} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {(
            [
              [m + 15, m + 15],
              [width - m - 15 - 22, m + 15],
              [m + 15, height - m - 15 - 22],
              [width - m - 15 - 22, height - m - 15 - 22],
            ] as const
          ).map(([x, y], i) => (
            <g key={i} fill={colour}>
              <rect x={x} y={y} width="22" height="4.5" />
              <rect x={x} y={y} width="4.5" height="22" />
            </g>
          ))}
        </svg>
      </>
    );
  }

  return null;
}

export function CertificatePreview({
  design,
  values = SAMPLE_VALUES,
  className,
}: {
  design: CertificateDesign;
  values?: Record<string, string>;
  className?: string;
}) {
  const portrait = design.orientation === "PORTRAIT";
  const ratio = portrait ? 297 / 210 : 210 / 297;
  const height = Math.round(BASE_W * ratio);
  const { outer, scale } = useScaleToFit(BASE_W);

  const serif = design.fontFamily === "SERIF";
  const fontStack = serif
    ? '"Times New Roman", Times, Georgia, serif'
    : 'Helvetica, Arial, system-ui, sans-serif';

  const fill = (text: string) => fillPlaceholders(text, values);
  const signatories = design.signatories.filter(
    (entry) => entry.name.trim() || entry.title.trim(),
  );
  const ribbon = design.border.style === "RIBBON_HEADER";

  return (
    <div
      ref={outer}
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio: portrait ? "210 / 297" : "297 / 210" }}
    >
      <div
        style={{
          width: BASE_W,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          position: "absolute",
          top: 0,
          left: 0,
          background: design.palette.background,
          color: design.palette.ink,
          fontFamily: fontStack,
          overflow: "hidden",
        }}
      >
        {design.backgroundUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={design.backgroundUrl}
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        )}

        {design.watermarkText.trim() && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: "rotate(-28deg)",
              color: design.palette.accent,
              opacity: 0.06,
              fontSize: portrait ? 92 : 118,
              fontWeight: 700,
              letterSpacing: 6,
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            {design.watermarkText.toUpperCase()}
          </div>
        )}

        <Border design={design} width={BASE_W} height={height} />

        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: `${ribbon ? 108 : 66}px 84px 56px`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <Crest
            style={design.institution.crest}
            colour={design.palette.accent}
            monogram={design.institution.name || "GE"}
          />

          {design.institution.name.trim() && (
            <div
              style={{
                marginTop: 6,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: 3.4,
                textTransform: "uppercase",
              }}
            >
              {design.institution.name}
            </div>
          )}
          {design.institution.department.trim() && (
            <div
              style={{
                marginTop: 3,
                fontSize: 12,
                letterSpacing: 1.6,
                color: design.palette.muted,
              }}
            >
              {design.institution.department}
            </div>
          )}

          <div
            style={{
              marginTop: 22,
              fontSize: portrait ? 34 : 42,
              fontWeight: 700,
              color: design.palette.accent,
              lineHeight: 1.1,
            }}
          >
            {fill(design.preTitle)}
          </div>

          <div
            style={{
              marginTop: 12,
              width: 130,
              height: 1.5,
              background: design.palette.accent,
            }}
          />

          {design.recipientLabel.trim() && (
            <div
              style={{
                marginTop: 20,
                fontSize: 15,
                fontStyle: "italic",
                color: design.palette.muted,
              }}
            >
              {fill(design.recipientLabel)}
            </div>
          )}

          <div
            style={{
              marginTop: 12,
              fontSize: portrait ? 40 : 48,
              fontWeight: 700,
              lineHeight: 1.1,
            }}
          >
            {values.learner_name ?? SAMPLE_VALUES.learner_name}
          </div>

          <div
            style={{
              marginTop: 16,
              fontSize: 16,
              lineHeight: 1.6,
              maxWidth: 700,
              color: design.palette.ink,
            }}
          >
            {fill(design.bodyText)}
          </div>

          <div style={{ flex: 1 }} />

          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 34,
                alignItems: "flex-end",
                flex: 1,
                justifyContent: signatories.length > 1 ? "flex-start" : "flex-start",
              }}
            >
              {signatories.map((entry, index) => (
                <div key={index} style={{ width: 196, textAlign: "center" }}>
                  {entry.signatureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={entry.signatureUrl}
                      alt=""
                      style={{ height: 34, objectFit: "contain", margin: "0 auto 2px" }}
                    />
                  ) : (
                    <div style={{ height: 34 }} />
                  )}
                  <div
                    style={{
                      borderTop: `1px solid ${design.palette.muted}`,
                      paddingTop: 6,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      {entry.name || " "}
                    </div>
                    <div style={{ fontSize: 11, color: design.palette.muted }}>
                      {entry.title}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Seal
              style={design.seal.style}
              accent={design.palette.accent}
              background={design.palette.background}
              label={design.seal.label}
              sublabel={design.seal.sublabel}
            />
          </div>

          <div
            style={{
              marginTop: 14,
              width: "100%",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              fontSize: 10,
              color: design.palette.muted,
              gap: 16,
            }}
          >
            <div style={{ textAlign: "left", lineHeight: 1.5 }}>
              {design.showCertificateId && (
                <div>
                  Certificate No.{" "}
                  {values.certificate_id ?? SAMPLE_VALUES.certificate_id}
                </div>
              )}
              {design.showIssueDate && (
                <div>
                  Issued{" "}
                  {values.completion_date ?? SAMPLE_VALUES.completion_date}
                </div>
              )}
            </div>

            {design.verificationLine.trim() && (
              <div style={{ flex: 1, textAlign: "center" }}>
                {fill(design.verificationLine)}
              </div>
            )}

            {design.showQrCode ? (
              <div
                style={{
                  width: 58,
                  height: 58,
                  display: "grid",
                  gridTemplateColumns: "repeat(7, 1fr)",
                  gap: 1,
                  padding: 3,
                  border: `1px solid ${design.palette.muted}`,
                  background: "#fff",
                }}
                aria-label="Verification QR code"
              >
                {Array.from({ length: 49 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      background:
                        [0, 1, 2, 5, 6, 7, 8, 12, 13, 14, 16, 20, 22, 24, 28,
                          30, 32, 34, 36, 40, 42, 44, 45, 46, 48].includes(i)
                          ? "#111"
                          : "transparent",
                    }}
                  />
                ))}
              </div>
            ) : (
              <div style={{ width: 58 }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
