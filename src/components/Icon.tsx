import type { CSSProperties } from "react";
const paths: Record<string, string> = {
  screen: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M8 21h8 M12 17v4",
  volume: "M4 9h4l5-4v14l-5-4H4z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14",
  book: "M4 4h5a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4z M20 4h-5a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h4z",
  layers: "m12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  repeat:
    "M20 7H7a4 4 0 0 0-4 4 M16 3l4 4-4 4 M4 17h13a4 4 0 0 0 4-4 M8 13l-4 4 4 4",
  settings: "M4 7h16 M4 17h16 M8 4v6 M16 14v6",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  plus: "M12 5v14 M5 12h14",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12 M18 6 6 18",
  down: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",
  trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7",
  download: "M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5",
  upload: "M12 16V4 m-5 5 5-5 5 5 M4 16v5h16v-5",
  lock: "M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3",
  leaf: "M20 3C5 2 2 10 6 16s14 4 14-13Z M4 21 16 9",
  edit: "m4 16 12-12 4 4L8 20H4z M13 7l4 4",
  info: "M12 11v6 M12 7v1 M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20",
  grip: "M8 5h.01 M16 5h.01 M8 12h.01 M16 12h.01 M8 19h.01 M16 19h.01",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z",
  clock: "M12 8v5l3 2 M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20",
};
export function Icon({
  name,
  size = 20,
  style,
}: {
  name: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name] ?? paths.book} />
    </svg>
  );
}
