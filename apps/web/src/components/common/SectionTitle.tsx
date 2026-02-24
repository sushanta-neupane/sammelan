interface SectionTitleProps {
  text1?: string;
  text2: string;
  text3?: string;
}

export default function SectionTitle({
  text1,
  text2,
  text3,
}: SectionTitleProps) {
  return (
    <div className="flex flex-col items-center text-center mt-32 px-4">
      {text1 && (
        <span className="px-3 py-1 rounded-full text-xs font-bold tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 uppercase mb-4">
          {text1}
        </span>
      )}
      <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">
        {text2}
      </h2>
      {text3 && (
        <p className="text-base md:text-lg text-slate-500 mt-4 max-w-2xl leading-relaxed">
          {text3}
        </p>
      )}
    </div>
  );
}
