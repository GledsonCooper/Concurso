import Image from "next/image";
import { Fragment } from "react";

/** Renderiza texto com **destaques** e imagens [[img:/q/arquivo.png|largura|altura]] */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[\[img:[^\]]+\]\]|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("[[img:")) {
          const [src, w, h] = p.slice(6, -2).split("|");
          const width = Number(w) || 200;
          const height = Number(h) || 200;
          const scale = width < 60 ? 2 : width < 200 ? 1.8 : 1.4;
          return (
            <Image
              key={i}
              src={src}
              alt="Figura da questão"
              width={Math.round(width * scale)}
              height={Math.round(height * scale)}
              className="my-2 inline-block max-w-full rounded-lg border border-slate-200 bg-white align-middle"
              unoptimized
            />
          );
        }
        if (p.startsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

export function RichText({ paragraphs, className = "" }: { paragraphs: string[]; className?: string }) {
  return (
    <div className={`rich space-y-2.5 leading-relaxed ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i}>
          <Inline text={p} />
        </p>
      ))}
    </div>
  );
}
