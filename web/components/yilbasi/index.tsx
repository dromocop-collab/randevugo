"use client";

// Yılbaşı gecesi 23:55'te geri sayım, 00:00'da havai fişek. Yılın kalanında hiçbir şey indirmez.
// Kaynak: yankare-kitler/yilbasi. Denemek için adresin sonuna ?yilbasi=dene ekle.
import { useEffect } from "react";
import { yilbasi } from "./yukle";

const RENKLER = ["#d7ff70", "#86efac"];

export function Yilbasi() {
  useEffect(() => yilbasi({ renkler: RENKLER, motor: () => import("./motor") }), []);
  return null;
}
