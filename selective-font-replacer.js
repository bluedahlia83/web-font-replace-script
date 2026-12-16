// ==UserScript==
// @name         Selective Font Replacer
// @namespace    local
// @version      1.2.2
// @description  대상 폰트를 유니코드 기반 문자별 폰트 분할해서 교체
// @author       bluedahlia83
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

"use strict";

const FALLBACK = "MixedCJK";
const STYLE_ID = "selective-font-replacer-fallback";

const TARGET_FONTS = [
  "Yu Gothic",
  "Yu Gothic Medium",
  "游ゴシック",
  "游ゴシック Medium",
  "Segoe UI",
  "Roboto",
  "Arial",
  "Helvetica",
  "Tahoma",
  "Verdana",
  "Apple SD Gothic Neo",
  "Meiryo",
  "メイリオ",
  "새굴림",
  "돋움",
  "돋움체",
  "Dotum",
  "DotumChe",
  "굴림",
  "굴림체",
  "Gulim",
  "GulimChe",
  "바탕",
  "바탕체",
  "Batang",
  "BatangChe",
  "맑은 고딕",
  "malgun",
  "Malgun Gothic",
  "SpotifyMixUI",
  "Motiva Sans",
];

const SEGMENTS = [
  // 1. 알파벳 및 기본 구두점
  {
    regular: ["Ubuntu-R", "Ubuntu"],
    bold: ["Ubuntu-B"],
    unicodeRange: [
      "U+0020-052F",
      "U+1E00-22FF",
      "U+2C60-2C7F",
      "U+2DE0-2DFF",
      "U+A640-A69F",
    ].join(", "),
  },
  // 2. 일본어 폰트 범위
  {
    regular: ["migu-1c-regular", "Migu 1C"],
    bold: ["migu-1c-bold"],
    unicodeRange: [
      "U+2300-25FF",
      "U+2600-27BF",
      "U+3000-312F",
      "U+3190-33FF",
      "U+3400-4DBF",
      "U+4E00-9FFF",
      "U+F900-FAFF",
      "U+FF00-FFEF",
      "U+20000-2A6DF",
    ].join(", "),
  },
  // 3. 한글
  {
    regular: ["Noto-Sans-KR", "Noto Sans KR"],
    bold: ["Noto-Sans-KR-Bold"],
    unicodeRange: [
      "U+1100-11FF",
      "U+3130-318F",
      "U+A960-A97F",
      "U+AC00-D7FF",
    ].join(", "),
  },
  // 4. 기타 문자
  {
    regular: ["NotoSansCJKjp-Regular", "Noto Sans CJK JP"],
    bold: ["NotoSansCJKjp-Bold"],
    unicodeRange: [
      "U+0530-10FF",
      "U+1200-1DFF",
      "U+27C0-2AFF",
      "U+2C00-2C5F",
      "U+2C80-2DDF",
      "U+2E00-2FFF",
      "U+4DC0-4DFF",
      "U+A000-A63F",
      "U+A6A0-A95F",
      "U+A980-ABFF",
      "U+FB00-FEFF",
      "U+FFF0-1F2FF",
      "U+1FB00-1FFFF",
      "U+2A6E0-10FFFF",
    ].join(", "),
  },
];

const WEIGHTS = ["300", "400", "500", "600", "700"];

const toSource = (names) => names.map((n) => `local("${n}")`).join(", ");
const normalize = (name) => name.replace(/^["']|["']$/g, "").toLowerCase();
const targets = new Map([...TARGET_FONTS, FALLBACK].map((name) => [normalize(name), name]));

// JS로 동적 등록되는 대상 웹폰트 차단
const OrigFontFace = window.FontFace;
window.FontFace = new Proxy(OrigFontFace, {
  construct(target, [family, ...rest], newTarget) {
    if (targets.has(normalize(String(family)))) family = "__blocked__";
    return Reflect.construct(target, [family, ...rest], newTarget);
  },
});

// font-weight별로 source 문자열을 생성 (Bold의 경우 Regular로 폴백)
const SOURCES = SEGMENTS.flatMap(({ regular, bold, unicodeRange }) =>
  WEIGHTS.map((weight) => ({
    source: toSource(Number(weight) <= 500 ? regular : [...bold, ...regular]),
    weight,
    unicodeRange,
  }))
);

// 대상 폰트에 대해 유니코드 범위별로 FontFace 등록
targets.forEach((family) => {
  for (const { source, weight, unicodeRange } of SOURCES) {
    document.fonts.add(new OrigFontFace(family, source, { weight, unicodeRange, display: "block" }));
  }
});

// 기본 폰트 패밀리 설정
function addFallback() {
  if (!document.documentElement || document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `body { font-family: "${FALLBACK}", "Noto Sans CJK JP", "Segoe UI Symbol", "Segoe UI Emoji", system-ui, sans-serif; }`;
  document.documentElement.appendChild(style);
}

// DOMContentLoaded 전에 실행되면 document.documentElement가 아직 없을 수 있음
if (document.documentElement) {
  addFallback();
} else {
  document.addEventListener("DOMContentLoaded", addFallback, { once: true });
}
