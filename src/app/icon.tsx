import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#e85a1f",
          borderRadius: 96,
        }}
      >
        <div
          style={{
            fontSize: 280,
            color: "white",
            fontWeight: 800,
            lineHeight: 1,
            fontFamily: "ui-rounded, system-ui, sans-serif",
          }}
        >
          P
        </div>
      </div>
    ),
    { ...size },
  );
}
