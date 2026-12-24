import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f5ec] text-[#17251f]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Secret Santa home">
          <span className="grid size-9 place-items-center rounded-2xl bg-[#b63e32] text-xl text-white shadow-sm sm:size-10">✳</span>
          <span className="whitespace-nowrap font-[family-name:var(--font-geist-sans)] text-base font-extrabold tracking-tight sm:text-lg">secret santa</span>
        </Link>
        <div className="flex items-center gap-3 sm:gap-6">
          <a className="hidden text-sm font-semibold text-[#58645c] transition hover:text-[#17251f] sm:block" href="#how-it-works">How it works</a>
          <Link href="/organizer/sign-in" className="shrink-0 whitespace-nowrap rounded-full border border-[#d9ded3] bg-white/70 px-3 py-2 text-xs font-bold transition hover:border-[#17251f] sm:px-4 sm:py-2.5 sm:text-sm">Organizer sign in</Link>
        </div>
      </nav>

      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 sm:px-8 sm:pb-24 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:pb-28 lg:pt-16">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#ead6b0] bg-[#fff9eb] px-4 py-2 text-xs font-extrabold uppercase tracking-[.16em] text-[#8d5422]">
            <span aria-hidden="true">✦</span> A little holiday magic, together
          </p>
          <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-black leading-[.9] tracking-[-.075em]">
            Big surprise.<br /><span className="font-serif font-medium italic tracking-[-.065em] text-[#b63e32]">Zero stress.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-7 text-[#5f6c62] sm:text-lg sm:leading-8">
            Bring your favorite people together for a Secret Santa that feels personal, stays private, and is actually fun to organize.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/organizer/sign-in" className="group flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-[#b63e32] px-6 text-base font-extrabold text-white shadow-[0_12px_30px_-14px_#b63e32] transition hover:-translate-y-0.5 hover:bg-[#9f3228]">
              Make your gift exchange <span className="transition group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
            <Link href="/join" className="flex min-h-14 items-center justify-center rounded-2xl border border-[#d9ded3] bg-white/65 px-6 text-base font-bold transition hover:bg-white">I have an invite</Link>
          </div>
          <p className="mt-5 text-xs font-medium text-[#788178]">Your match stays yours. Every participant sees only their own.</p>
        </div>

        <div className="relative mx-auto w-full max-w-[540px] lg:mr-0" aria-label="Illustration of a festive gift and a secret recipient card">
          <div className="absolute -left-5 top-8 size-24 rounded-full bg-[#e9b64d]/30 blur-2xl sm:-left-10 sm:size-40" />
          <div className="absolute -right-5 bottom-10 size-32 rounded-full bg-[#b63e32]/15 blur-3xl sm:-right-10 sm:size-48" />
          <div className="relative aspect-[1.02/1] rotate-2 rounded-[2.5rem] border border-white/80 bg-[#e8eee2] p-5 shadow-[0_30px_80px_-45px_#2f4735] sm:rounded-[3rem] sm:p-8">
            <div className="absolute left-7 top-7 -rotate-12 text-3xl text-[#e1aa3b] sm:left-10 sm:top-9 sm:text-4xl" aria-hidden="true">✦</div>
            <div className="absolute right-9 top-12 rotate-12 text-xl text-[#b63e32] sm:right-14 sm:top-14 sm:text-2xl" aria-hidden="true">✳</div>
            <div className="absolute bottom-8 left-10 -rotate-6 text-xl text-[#59745c] sm:bottom-12 sm:left-16 sm:text-2xl" aria-hidden="true">✦</div>
            <div className="absolute bottom-12 right-8 rotate-12 text-3xl text-[#d5a13c] sm:bottom-16 sm:right-12 sm:text-4xl" aria-hidden="true">✧</div>
            <div className="absolute left-1/2 top-1/2 w-[74%] -translate-x-1/2 -translate-y-1/2 -rotate-3 rounded-[2rem] bg-[#b63e32] p-2 shadow-2xl shadow-[#7e392d]/20 sm:rounded-[2.5rem] sm:p-3">
              <div className="relative flex aspect-[1.05/1] items-center justify-center overflow-hidden rounded-[1.55rem] border border-white/30 bg-[#c84d3d] sm:rounded-[2rem]">
                <div className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 bg-[#e7b84d] shadow-[0_0_0_1px_#d5a13c]" />
                <div className="absolute inset-x-0 top-[43%] h-[14%] bg-[#e7b84d] shadow-[0_0_0_1px_#d5a13c]" />
                <div className="absolute left-1/2 top-[43%] z-10 size-20 -translate-x-1/2 -translate-y-1/2 rounded-[1.5rem] border-[12px] border-[#e7b84d] bg-[#c84d3d] shadow-lg sm:size-28 sm:rounded-[2rem] sm:border-[16px]" />
                <div className="relative z-20 -rotate-6 rounded-2xl border border-[#eadab9] bg-[#fffaf0] px-4 py-3 shadow-xl sm:px-6 sm:py-4">
                  <p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#8b6d4a] sm:text-[10px]">your secret match</p>
                  <p className="mt-1 font-serif text-2xl font-bold italic text-[#263b2d] sm:text-4xl">Someone lovely</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#7c847a] sm:mt-2 sm:text-xs">tap to unwrap the surprise</p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rotate-1 rounded-full border border-[#ead6b0] bg-[#fffaf0] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[.15em] text-[#81562f] shadow-lg sm:px-5 sm:py-2.5 sm:text-xs">good gifts. good friends.</div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-t border-[#e7e5da] bg-[#fffdf7]">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="mb-9 flex flex-col justify-between gap-3 sm:mb-12 sm:flex-row sm:items-end">
            <div><p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#b63e32]">Easy as one, two, yay</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">The best part is the surprise.</h2></div>
            <p className="max-w-sm text-sm leading-6 text-[#69746b]">Set up the basics, then let everyone focus on finding that just-right gift.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <article className="rounded-3xl border border-[#ece9df] bg-[#fbf8ef] p-6 sm:p-7"><div className="grid size-11 place-items-center rounded-2xl bg-[#e8eee2] text-xl" aria-hidden="true">🪄</div><p className="mt-5 text-xs font-extrabold uppercase tracking-[.16em] text-[#8d5422]">01 / set it up</p><h3 className="mt-2 text-xl font-extrabold">Make your room</h3><p className="mt-2 text-sm leading-6 text-[#69746b]">Pick a date and budget, set a private room PIN, and share one invite with your group.</p></article>
            <article className="rounded-3xl border border-[#ece9df] bg-[#fbf8ef] p-6 sm:p-7"><div className="grid size-11 place-items-center rounded-2xl bg-[#f7e8df] text-xl" aria-hidden="true">🎁</div><p className="mt-5 text-xs font-extrabold uppercase tracking-[.16em] text-[#8d5422]">02 / make a wish</p><h3 className="mt-2 text-xl font-extrabold">Drop a few hints</h3><p className="mt-2 text-sm leading-6 text-[#69746b]">Everyone adds a wishlist, so the gift feels thoughtful and the guessing stays fun.</p></article>
            <article className="rounded-3xl border border-[#ece9df] bg-[#fbf8ef] p-6 sm:p-7"><div className="grid size-11 place-items-center rounded-2xl bg-[#f8edcf] text-xl" aria-hidden="true">🤫</div><p className="mt-5 text-xs font-extrabold uppercase tracking-[.16em] text-[#8d5422]">03 / unwrap the mystery</p><h3 className="mt-2 text-xl font-extrabold">Reveal your person</h3><p className="mt-2 text-sm leading-6 text-[#69746b]">Matches respect every exclusion. Each friend sees only who they’re gifting.</p></article>
          </div>
        </div>
      </section>
      <footer className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-xs font-medium text-[#788178] sm:flex-row sm:justify-between sm:px-8 lg:px-12"><span>Made for friends who make the holidays.</span><span>Private by design · Merry gifting ✦</span></footer>
    </main>
  );
}
