export default function Footer() {
  return (
    <footer className="mt-20  ">
      <div className="border-t border-slate-200 px-6 py-5 text-center text-xs text-slate-500 md:px-10">
        © {new Date().getFullYear()} Sammelan. All rights reserved.
      </div>
    </footer>
  );
}
