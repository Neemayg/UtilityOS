import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return (
    <main className="page prose">
      <h1>Privacy</h1>
      <p><strong>Your files never leave your device.</strong> Every UtilityOS tool runs inside your browser. When you merge or convert a file, the work happens on your computer, and the result is saved straight back to it.</p>
      <h2>How this is enforced</h2>
      <ul>
        <li>The site sends a security policy (<code>connect-src &apos;self&apos;</code>) that stops the page from sending data to any other website.</li>
        <li>No analytics, trackers, ads, third-party scripts, fonts or CDNs are used.</li>
        <li>All processing code is served from this site, so tools keep working offline after your first visit.</li>
      </ul>
      <h2>What is stored, and where</h2>
      <p>Only in your own browser: favourites, recently used tools, settings, and a 30-day history of file <em>names and sizes</em>. File contents are never stored. You can clear everything in Settings.</p>
      <h2>Check it yourself</h2>
      <p>Open a tool, turn off Wi-Fi, and process a file. It still works, because nothing needs the internet.</p>
      <h2>Built with open-source software</h2>
      <p>Thanks to the projects that make this possible, all running on your device: pdf.js (Mozilla), pdf-lib, qpdf, Tesseract and tesseract.js, Mediabunny, the <a href="https://lame.sourceforge.io/">LAME MP3 encoder</a> (LGPL), docx, docx-preview, fflate, UPNG and Dexie.</p>
    </main>
  );
}
