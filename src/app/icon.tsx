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
          background: "#2563eb",
          borderRadius: 96,
        }}
      >
        <div
          style={{
            fontSize: 200,
            color: "white",
            fontWeight: 700,
          }}
        >
          M
        </div>
      </div>
    ),
    { ...size },
  );
}
