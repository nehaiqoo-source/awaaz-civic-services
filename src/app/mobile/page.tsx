import Link from 'next/link'
import { BookmarkletCopy, BookmarkletDrag } from '@/components/BookmarkletInstall'

export const metadata = {
  title: 'Awaaz on your phone: one-tap bookmark',
  description:
    'Fill government forms by voice on any phone browser, without installing an app. Save the Awaaz bookmark once, then tap it on any form.',
  alternates: { canonical: '/mobile' },
}

export default function MobilePage() {
  return (
    <main>
      <header className="hero">
        <p className="eyebrow">Phone and any browser · फ़ोन पर</p>
        <h1>Awaaz on your phone</h1>
        <p className="lede">
          Save one bookmark, then tap it on any form. Awaaz asks each question aloud and fills in what you say. No app to install.
        </p>
        <p className="lede" lang="hi">
          एक बार बुकमार्क सेव करें। फिर किसी भी फ़ॉर्म पर उसे दबाएँ, Awaaz सवाल बोलकर पूछेगा और आपका जवाब भर देगा।
        </p>
      </header>

      <section className="card" aria-labelledby="what-title">
        <h2 id="what-title">What is this code? · यह कोड क्या है?</h2>
        <p>
          Phones cannot install browser extensions, so Awaaz comes as a <strong>bookmark</strong>. Instead of a website address, this
          bookmark holds a short piece of code. When you tap it on a form page, it opens the Awaaz panel at the bottom of that page.
        </p>
        <p lang="hi">
          फ़ोन पर एक्सटेंशन नहीं लगता, इसलिए Awaaz एक बुकमार्क की तरह आता है। इस बुकमार्क में वेबसाइट के पते की जगह एक छोटा कोड होता है।
          किसी फ़ॉर्म पर इसे दबाने से उसी पेज पर Awaaz खुल जाता है।
        </p>
        <ul className="steps">
          <li>The code only loads Awaaz from www.awaaz.help. You can read it below, and the whole project is open source.</li>
          <li>Nothing happens until you tap Start. The microphone is used only while you answer.</li>
          <li>Awaaz never fills passwords, OTPs or Aadhaar numbers, and it never presses Submit. You do that yourself.</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="copy-title">
        <h2 id="copy-title">Step 1: Copy the code · कोड कॉपी करें</h2>
        <BookmarkletCopy />
      </section>

      <section className="card" aria-labelledby="android-title">
        <h2 id="android-title">Step 2 on Android (Chrome) · एंड्रॉयड पर</h2>
        <ol className="steps">
          <li>
            On this page, tap the <strong>⋮</strong> menu (top right) and tap the <strong>☆ star</strong>. This saves a bookmark.
            <br /><span lang="hi">ऊपर दाईं ओर ⋮ दबाएँ, फिर ☆ तारा दबाएँ।</span>
          </li>
          <li>
            A message &ldquo;Bookmarked&rdquo; appears at the bottom. Tap <strong>Edit</strong> on it. (Missed it? ⋮ → Bookmarks →
            press and hold the new bookmark → Edit.)
            <br /><span lang="hi">नीचे &ldquo;Bookmarked&rdquo; आएगा, उसमें Edit दबाएँ।</span>
          </li>
          <li>
            Change the <strong>Name</strong> to <code>Awaaz</code>.
            <br /><span lang="hi">नाम की जगह Awaaz लिखें।</span>
          </li>
          <li>
            In <strong>URL</strong>, delete everything, then press and hold and choose <strong>Paste</strong>. The URL should now
            start with <code>javascript:</code>. Tap the back arrow to save.
            <br /><span lang="hi">URL में पहले से लिखा सब मिटाएँ, फिर कॉपी किया कोड पेस्ट करें। वापस वाला तीर दबाकर सेव करें।</span>
          </li>
        </ol>
      </section>

      <section className="card" aria-labelledby="iphone-title">
        <h2 id="iphone-title">Step 2 on iPhone (Safari) · आईफ़ोन पर</h2>
        <ol className="steps">
          <li>
            Tap the <strong>Share</strong> button (square with an arrow) and choose <strong>Add Bookmark</strong>. Name it{' '}
            <code>Awaaz</code> and tap Save.
          </li>
          <li>
            Open <strong>Bookmarks</strong> (the book icon), tap <strong>Edit</strong>, then tap the Awaaz bookmark.
          </li>
          <li>
            Delete the address, paste the copied code, and tap Done.
            <br /><span lang="hi">पता मिटाकर कॉपी किया कोड पेस्ट करें और Done दबाएँ।</span>
          </li>
        </ol>
        <p className="note">Safari&rsquo;s support for Hindi speech varies. Chrome on Android works best.</p>
      </section>

      <section className="card" aria-labelledby="use-title">
        <h2 id="use-title">Step 3: Use it on a form · फ़ॉर्म पर इस्तेमाल करें</h2>
        <ol className="steps">
          <li>
            Open the service website and go to its form. To try it now, open the <Link href="/demo-form">demo form</Link>.
            <br /><span lang="hi">जिस सेवा का फ़ॉर्म भरना है, वह पेज खोलें।</span>
          </li>
          <li>
            <strong>Android:</strong> tap the address bar and type <code>Awaaz</code>. In the list that appears, tap the result with the
            ☆ star (your bookmark). Do not press Enter: that only searches Google.
            <br />
            <strong>iPhone:</strong> open Bookmarks and tap Awaaz.
            <br /><span lang="hi">एंड्रॉयड पर: पता वाली पट्टी में Awaaz लिखें और ☆ वाले सुझाव पर टैप करें। Enter न दबाएँ।</span>
          </li>
          <li>
            The Awaaz panel opens at the bottom. Choose हिन्दी or English, tap <strong>Start</strong>, and allow the microphone when asked.
            <br /><span lang="hi">नीचे Awaaz खुलेगा। भाषा चुनें, Start दबाएँ, और माइक की अनुमति दें।</span>
          </li>
          <li>
            Answer each question by voice. Check the form, then press the site&rsquo;s Submit button yourself.
            <br /><span lang="hi">हर सवाल का जवाब बोलिए। फ़ॉर्म जाँचें और सबमिट खुद दबाइए।</span>
          </li>
        </ol>
      </section>

      <section className="card" aria-labelledby="desktop-title">
        <h2 id="desktop-title">On a computer · कंप्यूटर पर</h2>
        <p>
          Drag this button onto your bookmarks bar (press Ctrl+Shift+B, or ⌘+Shift+B on a Mac, if the bar is hidden). Then click it on
          any form. For daily use the <Link href="/install">browser extension</Link> is easier.
        </p>
        <BookmarkletDrag />
      </section>

      <section className="card" aria-labelledby="trouble-title">
        <h2 id="trouble-title">If it does not work · अगर काम न करे</h2>
        <ul className="steps">
          <li>
            <strong>Google search opened instead.</strong> You pressed Enter. Type Awaaz again and tap the ☆ suggestion.
          </li>
          <li>
            <strong>Nothing happens on one website.</strong> Some sites block outside scripts for security. On a computer, use the{' '}
            <Link href="/install">browser extension</Link> there.
          </li>
          <li>
            <strong>The microphone does not work.</strong> In Chrome, tap the icon left of the address, open Permissions and allow
            Microphone.
          </li>
          <li>
            <strong>It does not understand you.</strong> Check the language in the panel, speak close to the phone, and keep the internet on.
            Speech recognition comes from your browser.
          </li>
          <li>Forms inside an app, or inside a frame on the page, cannot be read.</li>
        </ul>
      </section>
    </main>
  )
}
