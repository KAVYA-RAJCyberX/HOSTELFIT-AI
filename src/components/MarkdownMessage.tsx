"use client";

import React from "react";

function formatInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length >= 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[#E4E2D8]/60 font-mono text-[12px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length >= 4) {
      return (
        <strong key={i} className="font-semibold text-[#1F2923]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length >= 3) {
      return (
        <em key={i} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function MarkdownMessage({ content }: { content: string }) {
  const blocks = content.split(/```([\s\S]*?)```/g);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (bIdx % 2 === 1) {
          const firstNewline = block.indexOf("\n");
          const codeBody =
            firstNewline >= 0 ? block.slice(firstNewline + 1) : block;
          return (
            <pre
              key={bIdx}
              className="p-3 rounded-xl bg-[#1F2923] text-[#FAF9F5] font-mono text-xs overflow-x-auto"
            >
              <code>{codeBody.trimEnd()}</code>
            </pre>
          );
        }

        const lines = block.split("\n");
        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              if (trimmed.startsWith("### ")) {
                return (
                  <h4 key={lIdx} className="font-semibold text-sm pt-1">
                    {formatInline(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith("## ")) {
                return (
                  <h3 key={lIdx} className="font-semibold text-base pt-1">
                    {formatInline(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith("> ")) {
                return (
                  <blockquote
                    key={lIdx}
                    className="border-l-2 border-[#4E7A5B] pl-3 py-1 text-xs text-[#5E6B63] bg-[#F3F1EA]/60 rounded-r-xl"
                  >
                    {formatInline(trimmed.slice(2))}
                  </blockquote>
                );
              }
              if (/^[-•*]\s+/.test(trimmed)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-[#4E7A5B] mt-1">•</span>
                    <span>{formatInline(trimmed.replace(/^[-•*]\s+/, ""))}</span>
                  </div>
                );
              }
              if (/^\d+\.\s+/.test(trimmed)) {
                const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-[#4E7A5B] font-medium tabular-nums">
                      {match?.[1]}
                    </span>
                    <span>{formatInline(match?.[2] || trimmed)}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{formatInline(trimmed)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
