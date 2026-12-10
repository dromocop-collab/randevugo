import type { CSSProperties, ReactNode } from "react";

/** Başlıkta tek satır (eski `<br />` ayrımının yerine). Kaydırınca satır maskeden yükselir; metin ve düzen aynı.
 *  Stil app/globals.css `.mask-line`. */
export function MaskLine({ children, i = 0 }: { children: ReactNode; i?: number }) {
  return <span className="mask-line" style={{ "--l": i } as CSSProperties}><span>{children}</span></span>;
}
