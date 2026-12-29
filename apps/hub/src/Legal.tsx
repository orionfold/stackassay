/**
 * Privacy for Stack Assay, in plain words, one column. Nothing is sold (2026-12-28: the research, every Stack and
 * Assay Platform are free and open source under the Apache 2.0 licence, published by Orionfold LLC), so the terms of
 * sale and the refunds page are gone, and this page no longer describes payments. Two sections that were on the terms
 * page and are not about a sale stay here: the free account's terms and the note on the people pictured.
 */
export type LegalId = 'privacy'

const UPDATED = '2026-12-28'
const SUPPORT = 'support@stackassay.com'

type Block = string | { list: string[] }
interface Doc {
  title: string
  lede: string
  sections: { id: string; heading: string; body: Block[] }[]
}

export const LEGAL: Record<LegalId, Doc> = {
  privacy: {
    title: 'Privacy',
    lede: 'What we collect, why, where it is kept and how to have it deleted. We do not sell personal data.',
    sections: [
      {
        id: 'collect',
        heading: 'What we collect',
        body: [
          {
            list: [
              'For the newsletter, we collect your email address, the topics you chose and when you confirmed, plus the campaign tags of the link that brought you (utm_source and the like) and the site that referred you, if your browser remembered any, and which form on which page of this site you used, so we can see which campaigns and pages grow the list. It is kept in our database on Cloudflare until you unsubscribe or ask us to delete it.',
              'On the ideas pages, when you give your address after picking a field, asking about a brief or saying you would build one, we keep that field and that brief with your address, so the weekly email can carry briefs from your field and we can write when a brief’s missing parts are ready. We count them in total to decide what to build next. They are kept with your subscription, and deleted with it.',
              'When you ask us for something we do not have yet, and give your address, we keep what you asked for and the day with your address. That covers What AI can do, a part on an idea brief, a claim on a brief to check, who can stop a brief, a claim of a Signal read for the lab to run, a trend to read next, more briefs in a field, and a Stack that is held back. We use it to write to you when it is out, and we count asks per thing, in total, to decide what the lab takes up next. Your browser notes the ask too (local storage), so the form can say you already asked. An account on the same address lists your asks and where each stands, and shows them to nobody but you. They are kept with your subscription, and deleted with it.',
              'On an idea brief, your own answers to its questions, what you say you bring and your shortlist are kept in your browser (local storage) and are not sent to us unless you press Save (see Your account and your saved read, below). We count that an answer was given or a button pressed, Save included, and on which brief, in site analytics; never what you answered. Clearing your read on a brief, or clearing your browser, removes the browser’s copy.',
              'On a Signal read, a lab story, a track, a Stack and What AI can do, the calls you make on a claim and the things you keep are held in your browser (local storage) with your read, and are not sent to us unless you press Save. We count that a press was made and on which thing, in site analytics; never who made it. A link you copy from one of these pages carries tags that say it was copied from the site, and nothing about you. Words you select and keep on a story or a read are kept the same way. Where you stopped in a lab story (the part you were in and the parts you read through) is noted in your browser with your read, so the page can offer to go on from there, and is sent to us only when your read is saved to an account.',
              'For lab books, when you ask for a book, on its page or in a story, a Stack’s page or a track’s page, we collect your email address, the book and when you asked, plus the campaign tags of the link that brought you (utm_source and the like), if it had any, and which form on which page you used. The form subscribes you through the same confirmation email, and we email the download links once you confirm. It is kept with your subscription, and deleted with it.',
              'For inquiries, we collect the name, email, company and message you send through the form on an idea brief that asks for help building it (which adds the brief), or with Own this Stack in Assay Platform, kept so we can answer you, count demand for each Stack, and stop repeated messages. When you ask for help building a brief, we do not pass your details to a builder or an agency without asking you first.',
              'When you tell us what we missed on an idea brief, we collect your name, email, the line you send, the link you give and that you agreed to its use. We read the page you link before anything on the brief changes, we may use what you say to correct the brief, and we write back to say what we did with it. Your words and your name are never shown on the site, and this does not add you to our list. It is kept with the other messages sent to us.',
              'For site analytics, Google Analytics records pages viewed, approximate location, device and browser, using cookies. Cloudflare Web Analytics counts visits without cookies.',
              'To sign in to your account, we email a one-time link to the address you saved your read or made an ask with. Your session is kept in your browser (local storage) for up to 7 days; signing out removes it, and with it the browser’s copy of a read your account keeps. We use no account cookies and no passwords.',
              'You can also add a passkey to your account and sign in with it instead of the link. Your browser or password manager keeps the passkey and checks your fingerprint, face or device PIN; that check never reaches us. We keep the passkey’s public key, the label your browser gave it (such as Chrome on Mac), when you added it and when you last used it, and nothing that could sign in for you. While you sign in we keep a one-time challenge for five minutes, with a hash of your network address, so a burst of attempts can be refused. You can remove a passkey from your account at any time.',
            ],
          },
          'The labs run in your browser. Recorded runs need no account; anything you type into a live lab is sent only to the model provider you choose.',
        ],
      },
      {
        id: 'account',
        heading: 'Your account and your saved read',
        body: [
          'An account is an email address and what is kept under it, which is a read saved to it, the asks made with it, or both. An account costs nothing.',
          'Until you press Save, your read stays in your browser. When you press Save and give your address, your browser sends your read with it and we email you a sign-in link. We hold the read for the 15 minutes the link works. If you use the link, the read is kept with your account. If you never use it, the read is deleted within the hour. If you are already signed in, Save keeps it with your account straight away.',
          'A saved read holds these things.',
          {
            list: [
              'Your email address and when you saved.',
              'Your name and company, if you give them on one of our forms or on your account, so that our forms fill them in and do not ask again.',
              'What you bring, which is your fields of work, whether you would run the business alone with AI agents or with a small team, the fields where you did this work before or know people who buy it, whether you build with Claude Code or Codex, work with someone who does or not yet, and, on a brief that asks, whether you hold the standing its work needs or can sign its result. Beside each of these we keep the brief or Stack page you said it on, so your account can show you where it came from.',
              'For each brief, your answers to its questions, whether it is on your shortlist, when you last changed it and, once the brief has changed, how many of its changes you have opened it on.',
              'Your calls on claims of Signal reads, each with the day and where our own call, verdict and public record stood that day, and the things you kept, each with the day and its words as they stood, at most 600 characters.',
              'Your place in each lab story you open: the part you were in, the parts you read to their end, how many parts the story has and when you were last in it. It lets your account list your stories and lets another device go on from where you stopped.',
            ],
          },
          'While you are signed in, a change you make on an idea brief is saved to your account as you make it, and a browser you sign in on takes your account’s copy.',
          'We use a saved read to show you your ideas on your account and on the idea pages, and to suggest the parts and Stacks that fit them. We count answers in total, by brief and by field of work, to decide what to research and build. Nobody but you is shown your read, readers’ answers are not shown on this site, and we do not sell or share them.',
          'When we change something on a brief in your saved read, your account says what changed until you open the brief, and it says when our call, our verdict or the public record moves on a claim you called. We can also email you what changed on both, at most once in seven days. That email is off until you turn it on under Email in your account, and every one has a link that turns it off. For it we keep whether it is on, when the last one was sent and which changes it covered. The record of what changed on each brief is public and holds nothing about any reader.',
          'Saving does not subscribe you to anything. The weekly email is its own choice beside Save, unticked until you tick it, and you can leave it from any email or from your account.',
          'Your account has Download my read, which gives you all of the above as a file, and Delete my read, which removes it from our database and from your browser. Cloudflare’s restore history for the database, which we use only to recover from a failure, holds a deleted read for up to 30 days more. Nothing of the account remains.',
        ],
      },
      {
        id: 'software',
        heading: 'What our software sends us',
        body: [
          'Stacks, Assay Platform and our plugin run on your machines. They call home only in limited ways, with your permission, telling you the specific information they send, and for your benefit only. Your code, tasks, results and model keys stay with you; model calls go to the provider you choose, not to us. These are the only calls.',
          {
            list: [
              'Installs and upgrades come from the public npm registry, which npm, Inc. runs under its own privacy policy. We do not see them.',
              'New lab content, in Platform, is on by default and said once on its Home, with a one-click off there and a setting (PLATFORM_CONTENT_FEED=0). At most once every six hours, Platform fetches the public list of our tracks, findings, Stack releases and stories (stackassay.com/data/manifest.json) so it can show what is new. It sends nothing but the request, with no key, cookie, profile or project.',
              'Own this Stack, in Platform, sends your note, name, email and company, only when you press Send, so we can reply. Platform keeps a copy and shows what was sent.',
              'Each time the Signal plugin for Claude Code and Codex runs its skill, it fetches two public files, our claims ledger and our Signal reads (stackassay.com/data/claims.json and signals.json). It sends nothing but the two requests, with no key, cookie, repository or post. The plugin holds no programs and stores nothing. Remove it and the requests stop.',
            ],
          },
          'Nothing reports usage, setup progress, runs or errors to us. If a release ever adds a call, its release notes and this page will say what it sends and how to turn it off before it ships.',
        ],
      },
      {
        id: 'processors',
        heading: 'Who processes it for us',
        body: [
          {
            list: [
              'Cloudflare hosts the site, the newsletter database and our account service, where a saved read is kept.',
              'Resend sends our emails, which are confirmations, stories, release notes, sign-in links and inquiry notices. Our emails carry no tracking pixels, and their links are not routed through a tracker. Links from our emails to this site carry campaign tags (utm_source and the like) that say which email they came from, the same for every reader.',
              'Google provides Google Analytics.',
            ],
          },
        ],
      },
      {
        id: 'reader',
        heading: 'A free account for your read of the ideas',
        body: [
          'You can save your own read of our idea briefs, which is your answers to a brief’s questions, what you say you bring and your shortlist, to an account that costs nothing. It needs only an email address, and you sign in with a one-time link.',
          'The idea briefs and the reads on them, ours and yours, are research to help you decide for yourself. They are not advice and they are not a forecast that a business will work. What you do with an idea, and its risk and its reward, are yours.',
          'A saved read is yours. You can download it or delete it from your account at any time. A brief can change after you save your read of it. Your account says what changed, and emails you about it only if you turn that email on. We may change or end the free account, and if we end it we will email you first so you can download your read.',
        ],
      },
      {
        id: 'people',
        heading: 'People on this site',
        body: [
          'The people pictured on our idea pages are AI-generated models, not customers. We wrote the line beside each one to describe a kind of work; it is not a statement by a user or a review of anything we make.',
        ],
      },
      {
        id: 'rights',
        heading: 'Your choices and rights',
        body: [
          `Every email has a link to change topics or unsubscribe. Your account lets you download or delete a saved read yourself. To see, correct or delete anything else we hold about you, write to ${SUPPORT} and we will respond as the law where you live requires. You can block analytics cookies in your browser, or with Google’s opt-out add-on, and the site keeps working.`,
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        body: [`Stack Assay is run by Orionfold LLC. Privacy questions go to ${SUPPORT}.`],
      },
    ],
  },
}

function Blocks({ body }: { body: Block[] }) {
  return (
    <>
      {body.map((b, i) =>
        typeof b === 'string' ? (
          <p key={i} className="mt-3 max-w-3xl text-[17px] leading-relaxed text-ink-2">
            {b}
          </p>
        ) : (
          <ul key={i} className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-ink-2">
            {b.list.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        ),
      )}
    </>
  )
}

export function Legal({ id }: { id: LegalId }) {
  const doc = LEGAL[id]
  return (
    <>
      {doc.sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-32">
          <h2 id={`${s.id}-h`} className="font-display text-[1.75rem] leading-tight text-ink">
            {s.heading}
          </h2>
          <Blocks body={s.body} />
        </section>
      ))}
      <p className="text-[15px] text-ink-3">Last updated {UPDATED}.</p>
    </>
  )
}
