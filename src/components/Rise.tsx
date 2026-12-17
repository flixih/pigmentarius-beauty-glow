import type { ReactNode } from "react";

/** A headline whose lines rise out of a mask the first time it is seen. Pass one entry per line. */
const Rise = ({ lines, as: Tag = "h2", className = "", style }: { lines: ReactNode[]; as?: "h1" | "h2" | "p"; className?: string; style?: React.CSSProperties }) => (
  <Tag className={`rv ${className}`} style={style}>
    {lines.map((l, i) => (
      <span key={i} className="rv-line"><span style={{ ["--d" as string]: i }}>{l}</span></span>
    ))}
  </Tag>
);

export default Rise;
